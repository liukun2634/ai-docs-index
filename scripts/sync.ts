import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

import type {
  ApiPayload,
  CapabilityColumnMeta,
  ChangeEvent,
  IndexedDoc,
  LlmsFetchStatus,
  ProviderApiRecord,
  ProviderRegistryYaml,
  ProviderSnapshot,
  SdkReleaseItem,
} from './lib/types';
import { parseLlmsTxt, validateExpectedDomain } from './lib/llms-parser';
import { fetchRepoReleases } from './lib/releases-parser';
import { buildChangesPayload, diffProviderDocs, mergeHistoryEvents } from './lib/diff-engine';
import { generateAtomFeed } from './lib/feed-generator';
import { generateSelfLlmsTxt } from './lib/llms-generator';
import { writeSocialAssets } from './lib/social-assets';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const PROVIDERS_DIR = path.join(ROOT_DIR, 'providers');
const SNAPSHOTS_DIR = path.join(ROOT_DIR, 'snapshots');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const HISTORY_FILE = path.join(SNAPSHOTS_DIR, '_history.json');

const REPO_URL = 'https://github.com/liukun2634/ai-docs-index';
const SITE_URL = 'https://liukun2634.github.io/ai-docs-index/';

const CAPABILITY_COLUMNS: CapabilityColumnMeta[] = [
  {
    key: 'prompt_caching',
    label: 'Prompt Caching',
    shortLabel: 'Caching',
    description: 'Prefix/KV cache reuse, explicit breakpoints, TTLs, and cache hit diagnostics.',
  },
  {
    key: 'tool_calling',
    label: 'Tool Calling',
    shortLabel: 'Tools',
    description: 'Function calling schemas, parallel tool invocations, and server-side tools.',
  },
  {
    key: 'structured_outputs',
    label: 'Structured Outputs',
    shortLabel: 'Structured',
    description: 'Constrained decoding with strict JSON Schema, Pydantic, or Zod validation.',
  },
  {
    key: 'agents_subagents',
    label: 'Agents / Subagents',
    shortLabel: 'Agents',
    description: 'Multi-turn agent loops, isolated subagent delegation, handoffs, and SDK harnesses.',
  },
  {
    key: 'compaction_context',
    label: 'Compaction / Context',
    shortLabel: 'Compaction',
    description: 'Server-side & harness compaction, memory files (AGENTS.md/CLAUDE.md), and tool retrieval.',
  },
  {
    key: 'mcp',
    label: 'MCP',
    shortLabel: 'MCP',
    description: 'Model Context Protocol client/server transports, remote connectors, and official Docs MCP.',
  },
  {
    key: 'evals',
    label: 'Evals',
    shortLabel: 'Evals',
    description: 'Trace grading, deterministic harness checks, batch evaluators, and load testing.',
  },
];

async function readJsonSafe<T>(filePath: string): Promise<T | null> {
  try {
    const content = await readFile(filePath, 'utf8');
    return JSON.parse(content) as T;
  } catch {
    return null;
  }
}

async function loadProviderRegistries(): Promise<ProviderRegistryYaml[]> {
  const entries = await readdir(PROVIDERS_DIR);
  const yamlFiles = entries.filter((f) => f.endsWith('.yaml') || f.endsWith('.yml')).sort();

  const providers: ProviderRegistryYaml[] = [];
  for (const file of yamlFiles) {
    const raw = await readFile(path.join(PROVIDERS_DIR, file), 'utf8');
    const parsed = YAML.parse(raw) as ProviderRegistryYaml;
    providers.push(parsed);
  }

  return providers.sort((a, b) => a.order - b.order);
}

async function fetchProviderLlmsDocs(
  reg: ProviderRegistryYaml,
  prevSnapshot: ProviderSnapshot | null,
): Promise<{
  status: LlmsFetchStatus;
  urls: string[];
  docs: IndexedDoc[];
  error?: string;
}> {
  if (!reg.llmsTxt) {
    return {
      status: 'not_published',
      urls: [],
      docs: [],
    };
  }

  const targetUrls = [reg.llmsTxt.url, ...(reg.llmsTxt.extraUrls ?? [])];
  const mergedByKey = new Map<string, IndexedDoc>();
  let anySuccess = false;
  let sawDomainMismatch = false;
  const errors: string[] = [];

  for (const targetUrl of targetUrls) {
    try {
      const res = await fetch(targetUrl, {
        headers: {
          'User-Agent': 'ai-docs-index/1.0 (+https://github.com/liukun2634/ai-docs-index)',
          Accept: 'text/plain, text/markdown, */*',
        },
        signal: AbortSignal.timeout(35000),
      });

      if (!res.ok) {
        errors.push(`${targetUrl} returned HTTP ${res.status}`);
        continue;
      }

      if (!validateExpectedDomain(res.url, reg.llmsTxt.expectedDomains)) {
        sawDomainMismatch = true;
        errors.push(
          `${targetUrl} redirected to unexpected host (${new URL(res.url).hostname})`,
        );
        continue;
      }

      const body = await res.text();
      // Guard against HTML error pages masquerading as HTTP 200
      const trimmedStart = body.trimStart().slice(0, 120).toLowerCase();
      if (trimmedStart.startsWith('<!doctype html') || trimmedStart.startsWith('<html')) {
        errors.push(`${targetUrl} returned HTML instead of Markdown llms.txt`);
        continue;
      }

      const docs = parseLlmsTxt(body, res.url);
      for (const doc of docs) {
        const key = doc.mdUrl ?? doc.url;
        if (!mergedByKey.has(key)) {
          mergedByKey.set(key, doc);
        }
      }
      anySuccess = true;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      errors.push(`${targetUrl}: ${message}`);
    }
  }

  if (anySuccess) {
    const docs = Array.from(mergedByKey.values()).sort((a, b) =>
      (a.mdUrl ?? a.url).localeCompare(b.mdUrl ?? b.url),
    );
    return {
      status: 'ok',
      urls: targetUrls,
      docs,
      error: errors.length > 0 ? errors.join('; ') : undefined,
    };
  }

  // Preserve previous docs if transient failure occurs so snapshots don't churn
  return {
    status: sawDomainMismatch ? 'domain_mismatch' : 'unreachable',
    urls: targetUrls,
    docs: prevSnapshot?.docs ?? [],
    error: errors.join('; ') || 'Unreachable during sync',
  };
}

async function fetchSdkVersionsMap(url?: string): Promise<Record<string, string> | undefined> {
  if (!url) return undefined;
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'ai-docs-index/1.0' },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return undefined;
    const json = (await res.json()) as Record<string, unknown>;
    const clean: Record<string, string> = {};
    for (const [k, v] of Object.entries(json)) {
      if (typeof v === 'string') clean[k] = v;
    }
    return Object.keys(clean).length > 0 ? clean : undefined;
  } catch {
    return undefined;
  }
}

async function main(): Promise<void> {
  const syncedAt = new Date().toISOString();
  await mkdir(SNAPSHOTS_DIR, { recursive: true });
  await mkdir(PUBLIC_DIR, { recursive: true });

  const registries = await loadProviderRegistries();
  const existingHistory = (await readJsonSafe<ChangeEvent[]>(HISTORY_FILE)) ?? [];

  console.log(`Syncing ${registries.length} curated AI & Agent providers...`);

  const snapshotsMap = new Map<string, ProviderSnapshot>();
  const allNewDiffEvents: ChangeEvent[] = [];

  await Promise.all(
    registries.map(async (reg) => {
      const snapshotPath = path.join(SNAPSHOTS_DIR, `${reg.id}.json`);
      const prevSnapshot = await readJsonSafe<ProviderSnapshot>(snapshotPath);

      const uniqueRepos = Array.from(
        new Set(reg.canonicalSdks.map((s) => s.repo).filter((r): r is string => Boolean(r))),
      );

      const [llmsResult, sdkVersions, repoReleaseLists] = await Promise.all([
        fetchProviderLlmsDocs(reg, prevSnapshot),
        fetchSdkVersionsMap(reg.sdkVersionsJsonUrl),
        Promise.all(uniqueRepos.map((repo) => fetchRepoReleases(reg.id, reg.name, repo, 15))),
      ]);

      let releases: SdkReleaseItem[] = repoReleaseLists
        .flat()
        .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));

      if (releases.length === 0 && prevSnapshot?.releases?.length) {
        releases = prevSnapshot.releases;
      }

      const nextSnapshot: ProviderSnapshot = {
        providerId: reg.id,
        providerName: reg.name,
        syncedAt,
        llmsTxtStatus: llmsResult.status,
        llmsTxtUrls: llmsResult.urls,
        ...(llmsResult.error ? { llmsTxtError: llmsResult.error } : {}),
        docCount: llmsResult.docs.length,
        docs: llmsResult.docs,
        ...(sdkVersions
          ? { sdkVersions }
          : prevSnapshot?.sdkVersions
            ? { sdkVersions: prevSnapshot.sdkVersions }
            : {}),
        releases,
      };

      const diffEvents = diffProviderDocs(prevSnapshot, nextSnapshot, reg.category);
      allNewDiffEvents.push(...diffEvents);
      snapshotsMap.set(reg.id, nextSnapshot);

      await writeFile(snapshotPath, `${JSON.stringify(nextSnapshot, null, 2)}\n`, 'utf8');

      console.log(
        `  [${nextSnapshot.llmsTxtStatus.padEnd(15)}] ${reg.name.padEnd(28)} docs=${String(nextSnapshot.docCount).padStart(4)}  releases=${String(releases.length).padStart(2)}  diffs=${diffEvents.length}`,
      );
    }),
  );

  const mergedHistory = mergeHistoryEvents(existingHistory, allNewDiffEvents, 300);
  await writeFile(HISTORY_FILE, `${JSON.stringify(mergedHistory, null, 2)}\n`, 'utf8');

  const changesPayload = buildChangesPayload(registries, snapshotsMap, mergedHistory, syncedAt);

  const providerApiRecords: ProviderApiRecord[] = registries.map((reg) => {
    const snap = snapshotsMap.get(reg.id)!;
    const enrichedSdks = reg.canonicalSdks.map((sdk) => {
      const latestForRepo = sdk.repo
        ? snap.releases.find(
            (r) =>
              r.repo === sdk.repo &&
              (!sdk.releaseTagPrefix || r.tag.startsWith(sdk.releaseTagPrefix)),
          )
        : undefined;
      const langKey = sdk.language.toLowerCase();
      const versionFromJson = snap.sdkVersions?.[langKey];
      return {
        ...sdk,
        ...(latestForRepo?.tag
          ? { latestVersion: latestForRepo.tag, latestReleaseAt: latestForRepo.publishedAt }
          : versionFromJson
            ? { latestVersion: `v${versionFromJson}` }
            : {}),
      };
    });

    return {
      ...reg,
      canonicalSdks: enrichedSdks,
      llmsTxtStatus: snap.llmsTxtStatus,
      ...(snap.llmsTxtError ? { llmsTxtError: snap.llmsTxtError } : {}),
      syncedAt: snap.syncedAt,
      indexedDocCount: snap.docCount,
      ...(snap.sdkVersions ? { sdkVersions: snap.sdkVersions } : {}),
      docs: snap.docs,
      recentReleases: snap.releases.slice(0, 6),
    };
  });

  const totalIndexedDocs = providerApiRecords.reduce((acc, p) => acc + p.indexedDocCount, 0);
  const providersWithLlmsTxt = providerApiRecords.filter((p) => p.llmsTxtStatus === 'ok').length;
  const providersWithDocsMcp = providerApiRecords.filter((p) => Boolean(p.docsMcpServer)).length;
  const totalCanonicalSdks = providerApiRecords.reduce((acc, p) => acc + p.canonicalSdks.length, 0);
  const totalDeprecatedTraps = providerApiRecords.reduce(
    (acc, p) => acc + p.deprecatedTraps.length,
    0,
  );

  const apiPayload: ApiPayload = {
    schemaVersion: '1.0.0',
    generatedAt: syncedAt,
    repoUrl: REPO_URL,
    siteUrl: SITE_URL,
    skillInstall: {
      npx: 'npx skills add liukun2634/ai-docs-index',
      claudeCode:
        'mkdir -p ~/.claude/skills/ai-docs-index && curl -fsSL https://raw.githubusercontent.com/liukun2634/ai-docs-index/main/skills/ai-docs-index/SKILL.md -o ~/.claude/skills/ai-docs-index/SKILL.md',
      rawSkillUrl:
        'https://raw.githubusercontent.com/liukun2634/ai-docs-index/main/skills/ai-docs-index/SKILL.md',
      apiCurl: `curl -fsSL ${SITE_URL}api.json | jq '.stats'`,
    },
    stats: {
      totalProviders: providerApiRecords.length,
      totalIndexedDocs,
      providersWithLlmsTxt,
      providersWithDocsMcp,
      totalCanonicalSdks,
      totalDeprecatedTraps,
      changes7d: changesPayload.windowSummary.docChanges7d,
      changes30d: changesPayload.windowSummary.docChanges30d,
      releases7d: changesPayload.windowSummary.releases7d,
      releases30d: changesPayload.windowSummary.releases30d,
    },
    capabilityColumns: CAPABILITY_COLUMNS,
    providers: providerApiRecords,
  };

  const atomXml = generateAtomFeed(changesPayload.events, SITE_URL, syncedAt);
  const selfLlmsTxt = generateSelfLlmsTxt(apiPayload);

  await Promise.all([
    writeFile(path.join(PUBLIC_DIR, 'api.json'), `${JSON.stringify(apiPayload, null, 2)}\n`, 'utf8'),
    writeFile(
      path.join(PUBLIC_DIR, 'changes.json'),
      `${JSON.stringify(changesPayload, null, 2)}\n`,
      'utf8',
    ),
    writeFile(path.join(PUBLIC_DIR, 'feed.xml'), atomXml, 'utf8'),
    writeFile(path.join(PUBLIC_DIR, 'llms.txt'), selfLlmsTxt, 'utf8'),
    writeSocialAssets(apiPayload, PUBLIC_DIR),
  ]);

  console.log(
    `\nSync complete: ${totalIndexedDocs} official .md docs indexed across ${providersWithLlmsTxt}/${providerApiRecords.length} live llms.txt endpoints | 7d releases=${changesPayload.windowSummary.releases7d}, 30d releases=${changesPayload.windowSummary.releases30d}.`,
  );
}

main().catch((err) => {
  console.error('Fatal sync error:', err);
  process.exit(1);
});
