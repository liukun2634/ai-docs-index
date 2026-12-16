import type {
  ChangeEvent,
  ChangesPayload,
  IndexedDoc,
  ProviderCategory,
  ProviderRegistryYaml,
  ProviderSnapshot,
  ProviderVelocity,
} from './types';

const DAY_MS = 24 * 60 * 60 * 1000;

export function docCanonicalKey(doc: IndexedDoc): string {
  return doc.mdUrl ?? doc.url;
}

/**
 * Computes deterministic documentation diff events between a previous provider snapshot
 * and a newly synced snapshot.
 *
 * Safeguards:
 * 1. Initial baseline run (prevSnapshot === null) emits 0 synthetic doc churn events.
 * 2. Transient fetch failures (nextSnapshot.llmsTxtStatus !== 'ok') emit 0 false removals.
 */
export function diffProviderDocs(
  prevSnapshot: ProviderSnapshot | null,
  nextSnapshot: ProviderSnapshot,
  providerCategory: ProviderCategory,
): ChangeEvent[] {
  if (!prevSnapshot || nextSnapshot.llmsTxtStatus !== 'ok') {
    return [];
  }

  // If previous snapshot had 0 docs (e.g., previously unreachable baseline), treat first successful fetch as baseline.
  if (prevSnapshot.docs.length === 0) {
    return [];
  }

  const prevByKey = new Map<string, IndexedDoc>();
  for (const d of prevSnapshot.docs) {
    prevByKey.set(docCanonicalKey(d), d);
  }

  const nextByKey = new Map<string, IndexedDoc>();
  for (const d of nextSnapshot.docs) {
    nextByKey.set(docCanonicalKey(d), d);
  }

  const events: ChangeEvent[] = [];

  for (const [key, doc] of nextByKey.entries()) {
    const prev = prevByKey.get(key);
    if (!prev) {
      events.push({
        id: `doc_added:${nextSnapshot.providerId}:${key}:${nextSnapshot.syncedAt.slice(0, 10)}`,
        kind: 'doc_added',
        providerId: nextSnapshot.providerId,
        providerName: nextSnapshot.providerName,
        providerCategory,
        title: doc.title,
        summary: doc.description
          ? `New official doc indexed under ${doc.section}: ${doc.description}`
          : `New official doc added to ${nextSnapshot.providerName} (${doc.section}).`,
        url: doc.url,
        mdUrl: doc.mdUrl,
        section: doc.section,
        timestamp: nextSnapshot.syncedAt,
      });
    } else if (
      prev.title !== doc.title ||
      (prev.description ?? '') !== (doc.description ?? '')
    ) {
      events.push({
        id: `doc_updated:${nextSnapshot.providerId}:${key}:${nextSnapshot.syncedAt.slice(0, 10)}`,
        kind: 'doc_updated',
        providerId: nextSnapshot.providerId,
        providerName: nextSnapshot.providerName,
        providerCategory,
        title: doc.title,
        summary: doc.description
          ? `Updated index metadata (${doc.section}): ${doc.description}`
          : `Updated documentation entry in ${doc.section}.`,
        url: doc.url,
        mdUrl: doc.mdUrl,
        section: doc.section,
        timestamp: nextSnapshot.syncedAt,
      });
    }
  }

  for (const [key, prevDoc] of prevByKey.entries()) {
    if (!nextByKey.has(key)) {
      events.push({
        id: `doc_removed:${nextSnapshot.providerId}:${key}:${nextSnapshot.syncedAt.slice(0, 10)}`,
        kind: 'doc_removed',
        providerId: nextSnapshot.providerId,
        providerName: nextSnapshot.providerName,
        providerCategory,
        title: prevDoc.title,
        summary: `Removed or relocated from ${nextSnapshot.providerName} llms.txt (${prevDoc.section}).`,
        url: prevDoc.url,
        mdUrl: prevDoc.mdUrl,
        section: prevDoc.section,
        timestamp: nextSnapshot.syncedAt,
      });
    }
  }

  return events;
}

export function mergeHistoryEvents(
  existingHistory: ChangeEvent[],
  newDiffEvents: ChangeEvent[],
  maxHistory = 300,
): ChangeEvent[] {
  const byId = new Map<string, ChangeEvent>();
  for (const ev of existingHistory) {
    byId.set(ev.id, ev);
  }
  for (const ev of newDiffEvents) {
    byId.set(ev.id, ev);
  }
  return Array.from(byId.values())
    .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
    .slice(0, maxHistory);
}

export function buildChangesPayload(
  registries: ProviderRegistryYaml[],
  snapshots: Map<string, ProviderSnapshot>,
  docHistoryEvents: ChangeEvent[],
  referenceNowIso: string,
): ChangesPayload {
  const nowMs = Date.parse(referenceNowIso);
  const cutoff7d = nowMs - 7 * DAY_MS;
  const cutoff30d = nowMs - 30 * DAY_MS;

  const releaseEvents: ChangeEvent[] = [];
  for (const reg of registries) {
    const snap = snapshots.get(reg.id);
    if (!snap) continue;
    for (const rel of snap.releases) {
      releaseEvents.push({
        id: rel.id,
        kind: 'sdk_release',
        providerId: reg.id,
        providerName: reg.name,
        providerCategory: reg.category,
        title: rel.title,
        summary: rel.summary,
        url: rel.url,
        mdUrl: null,
        repo: rel.repo,
        tag: rel.tag,
        timestamp: rel.publishedAt,
      });
    }
  }

  // Also include curated flagship doc highlights so developers exploring "Architecture / Guide"
  // or providers without GitHub releases always have direct high-signal entries in the feed.
  const highlightEvents: ChangeEvent[] = [];
  for (const reg of registries) {
    const snap = snapshots.get(reg.id);
    const baseTime = snap?.syncedAt ?? referenceNowIso;
    for (const hl of reg.highlights.slice(0, 2)) {
      highlightEvents.push({
        id: `highlight:${reg.id}:${hl.humanUrl}`,
        kind: 'curated_highlight',
        providerId: reg.id,
        providerName: reg.name,
        providerCategory: reg.category,
        title: hl.title,
        summary: hl.summary,
        url: hl.humanUrl,
        mdUrl: hl.mdUrl ?? null,
        section: hl.category,
        timestamp: baseTime,
      });
    }
  }

  const velocityByProvider: ProviderVelocity[] = registries.map((reg) => {
    const snap = snapshots.get(reg.id);
    const pDocs = docHistoryEvents.filter((e) => e.providerId === reg.id);
    const pRels = releaseEvents.filter((e) => e.providerId === reg.id);

    const docChanges7d = pDocs.filter((e) => Date.parse(e.timestamp) >= cutoff7d).length;
    const docChanges30d = pDocs.filter((e) => Date.parse(e.timestamp) >= cutoff30d).length;
    const releases7d = pRels.filter((e) => Date.parse(e.timestamp) >= cutoff7d).length;
    const releases30d = pRels.filter((e) => Date.parse(e.timestamp) >= cutoff30d).length;

    const allTimestamps = [...pDocs, ...pRels]
      .map((e) => Date.parse(e.timestamp))
      .filter((t) => !Number.isNaN(t))
      .sort((a, b) => b - a);

    return {
      providerId: reg.id,
      providerName: reg.name,
      category: reg.category,
      indexedDocs: snap?.docCount ?? 0,
      docChanges7d,
      docChanges30d,
      releases7d,
      releases30d,
      total7d: docChanges7d + releases7d,
      total30d: docChanges30d + releases30d,
      latestActivityAt: allTimestamps.length > 0 ? new Date(allTimestamps[0]).toISOString() : null,
    };
  });

  velocityByProvider.sort((a, b) => b.total30d - a.total30d || b.indexedDocs - a.indexedDocs);

  // Prevent monorepo Changeset release bursts from flooding the activity feed:
  // prioritize canonical releaseTagPrefix matches on the same day, and cap feed releases to 2 per (providerId, YYYY-MM-DD).
  const preferredPrefixesByProvider = new Map<string, string[]>();
  for (const reg of registries) {
    const prefixes = reg.canonicalSdks
      .map((s) => s.releaseTagPrefix)
      .filter((p): p is string => Boolean(p));
    if (prefixes.length > 0) {
      preferredPrefixesByProvider.set(reg.id, prefixes);
    }
  }

  const sortedReleasesForFeed = [...releaseEvents].sort((a, b) => {
    const dayA = a.timestamp.slice(0, 10);
    const dayB = b.timestamp.slice(0, 10);
    if (a.providerId === b.providerId && dayA === dayB) {
      const prefixes = preferredPrefixesByProvider.get(a.providerId);
      if (prefixes) {
        const aPref = prefixes.some((p) => (a.tag ?? '').startsWith(p)) ? 1 : 0;
        const bPref = prefixes.some((p) => (b.tag ?? '').startsWith(p)) ? 1 : 0;
        if (aPref !== bPref) return bPref - aPref;
      }
    }
    return Date.parse(b.timestamp) - Date.parse(a.timestamp);
  });

  const perProviderDayCount = new Map<string, number>();
  const cappedReleaseEvents: ChangeEvent[] = [];
  for (const relEv of sortedReleasesForFeed) {
    const dayBucket = `${relEv.providerId}:${relEv.timestamp.slice(0, 10)}`;
    const seenCount = perProviderDayCount.get(dayBucket) ?? 0;
    if (seenCount >= 2) continue;
    perProviderDayCount.set(dayBucket, seenCount + 1);
    cappedReleaseEvents.push(relEv);
  }

  const combinedEvents = [...docHistoryEvents, ...cappedReleaseEvents, ...highlightEvents].sort((a, b) => {
    // Keep genuine timestamped doc diffs and SDK releases ordered newest-first ahead of static curated highlights
    const aIsHighlight = a.kind === 'curated_highlight' ? 1 : 0;
    const bIsHighlight = b.kind === 'curated_highlight' ? 1 : 0;
    if (aIsHighlight !== bIsHighlight) return aIsHighlight - bIsHighlight;
    return Date.parse(b.timestamp) - Date.parse(a.timestamp);
  });

  const docChanges7d = docHistoryEvents.filter((e) => Date.parse(e.timestamp) >= cutoff7d).length;
  const docChanges30d = docHistoryEvents.filter((e) => Date.parse(e.timestamp) >= cutoff30d).length;
  const releases7d = releaseEvents.filter((e) => Date.parse(e.timestamp) >= cutoff7d).length;
  const releases30d = releaseEvents.filter((e) => Date.parse(e.timestamp) >= cutoff30d).length;

  return {
    schemaVersion: '1.0.0',
    generatedAt: referenceNowIso,
    windowSummary: {
      docChanges7d,
      docChanges30d,
      releases7d,
      releases30d,
      totalEvents7d: docChanges7d + releases7d,
      totalEvents30d: docChanges30d + releases30d,
    },
    velocityByProvider,
    events: combinedEvents.slice(0, 160),
  };
}
