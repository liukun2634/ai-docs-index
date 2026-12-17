import type { ApiPayload } from '../types';
import type { UiState } from '../state';
import { esc, extIcon, formatNumber } from '../utils/format';

export interface SearchHit {
  kind: 'Capability' | 'SDK' | 'Avoid Trap' | 'Doc (.md)';
  providerName: string;
  title: string;
  subtitle: string;
  url: string;
  mdUrl: string | null;
  score: number;
}

export function buildSearchIndex(api: ApiPayload): SearchHit[] {
  const hits: SearchHit[] = [];

  for (const p of api.providers) {
    for (const col of api.capabilityColumns) {
      const cap = p.capabilities[col.key];
      if (!cap.humanUrl) continue;
      hits.push({
        kind: 'Capability',
        providerName: p.name,
        title: `${p.name} — ${col.label}`,
        subtitle: cap.label,
        url: cap.humanUrl,
        mdUrl: cap.mdUrl ?? null,
        score: 30,
      });
    }

    for (const sdk of p.canonicalSdks) {
      hits.push({
        kind: 'SDK',
        providerName: p.name,
        title: `${sdk.packageName} (${sdk.language})${sdk.latestVersion ? ` · ${sdk.latestVersion}` : ''}`,
        subtitle: `${sdk.installCmd}${sdk.preferredApi ? ` — ${sdk.preferredApi}` : ''}`,
        url: sdk.docsUrl,
        mdUrl: null,
        score: 28,
      });
    }

    for (const trap of p.deprecatedTraps) {
      hits.push({
        kind: 'Avoid Trap',
        providerName: p.name,
        title: `Avoid: ${trap.legacyTarget}`,
        subtitle: `→ ${trap.replacement}`,
        url: trap.migrationUrl || p.docsHomeUrl,
        mdUrl: trap.migrationUrl?.endsWith('.md') ? trap.migrationUrl : null,
        score: 29,
      });
    }

    for (const doc of p.docs) {
      hits.push({
        kind: 'Doc (.md)',
        providerName: p.name,
        title: doc.title,
        subtitle: `${doc.section}${doc.description ? ` — ${doc.description}` : ''}`,
        url: doc.url,
        mdUrl: doc.mdUrl,
        score: 15,
      });
    }
  }

  return hits;
}

export function querySearchHits(index: SearchHit[], rawQuery: string, limit = 30): SearchHit[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) {
    return index.filter((h) => h.kind !== 'Doc (.md)').slice(0, 18);
  }

  const terms = q.split(/\s+/).filter(Boolean);
  const scored: Array<{ hit: SearchHit; rank: number }> = [];

  for (const hit of index) {
    const hayTitle = hit.title.toLowerCase();
    const hayProv = hit.providerName.toLowerCase();
    const haySub = hit.subtitle.toLowerCase();

    let matchesAll = true;
    let bonus = 0;

    for (const term of terms) {
      const inTitle = hayTitle.includes(term);
      const inProv = hayProv.includes(term);
      const inSub = haySub.includes(term);
      if (!inTitle && !inProv && !inSub) {
        matchesAll = false;
        break;
      }
      if (hayTitle.startsWith(term)) bonus += 25;
      else if (inTitle) bonus += 14;
      if (inProv) bonus += 10;
      if (inSub) bonus += 4;
    }

    if (matchesAll) {
      scored.push({ hit, rank: hit.score + bonus });
    }
  }

  scored.sort((a, b) => b.rank - a.rank);
  return scored.slice(0, limit).map((s) => s.hit);
}

function kindPillClasses(kind: SearchHit['kind']): string {
  switch (kind) {
    case 'Capability':
      return 'bg-teal-50 text-teal-700 border border-teal-200/90 dark:border-transparent dark:bg-emerald-500/15 dark:text-emerald-300';
    case 'SDK':
      return 'bg-sky-50 text-sky-700 border border-sky-200/90 dark:border-transparent dark:bg-sky-500/15 dark:text-sky-300';
    case 'Avoid Trap':
      return 'bg-rose-50 text-rose-700 border border-rose-200/90 dark:border-transparent dark:bg-rose-500/15 dark:text-rose-300';
    case 'Doc (.md)':
      return 'bg-slate-100 text-slate-700 border border-slate-200/90 dark:border-transparent dark:bg-zinc-800 dark:text-zinc-300';
  }
}

export function renderPaletteResults(hits: SearchHit[], selectedIndex: number): string {
  if (hits.length === 0) {
    return `<div class="p-8 text-center text-xs font-mono text-slate-500 dark:text-zinc-500">No matching docs, SDKs, or traps found.</div>`;
  }

  return hits
    .map((hit, idx) => {
      const active = idx === selectedIndex;
      return `
      <div
        data-palette-idx="${idx}"
        class="px-4 py-2.5 flex items-center justify-between gap-3 transition-colors ${
          active
            ? 'bg-teal-50/80 dark:bg-emerald-500/15'
            : 'hover:bg-slate-50 dark:hover:bg-zinc-900/70'
        }"
      >
        <a
          href="${esc(hit.url)}"
          target="_blank"
          rel="noopener noreferrer"
          class="min-w-0 flex-1"
        >
          <div class="flex items-center gap-2">
            <span class="rounded px-1.5 py-0.5 font-mono text-[10px] font-medium ${kindPillClasses(hit.kind)}">
              ${esc(hit.kind)}
            </span>
            <span class="font-mono text-[11px] text-slate-500 dark:text-zinc-400">${esc(hit.providerName)}</span>
          </div>
          <div class="mt-0.5 text-xs font-semibold text-slate-900 dark:text-zinc-100 truncate">
            ${esc(hit.title)}${extIcon()}
          </div>
          <div class="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
            ${esc(hit.subtitle)}
          </div>
        </a>
        ${
          hit.mdUrl
            ? `<button
                type="button"
                data-copy="${esc(hit.mdUrl)}"
                data-copy-label="Copied raw .md URL"
                class="shrink-0 rounded-md border border-teal-200/90 bg-teal-50 hover:bg-teal-100/80 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:hover:bg-emerald-500/20 px-2 py-1 font-mono text-[10px] text-teal-700 dark:text-emerald-300 cursor-pointer"
              >Copy .md</button>`
            : ''
        }
      </div>
      `;
    })
    .join('');
}

export function renderCommandPalette(
  hits: SearchHit[],
  state: UiState,
  totalIndexedDocs?: number,
): string {
  if (!state.paletteOpen) return '';
  const docsCountLabel =
    typeof totalIndexedDocs === 'number' ? formatNumber(totalIndexedDocs) : '5,000+';

  return `
  <div class="fixed inset-0 z-50 flex items-start justify-center pt-12 sm:pt-20 px-4">
    <div data-action="close-palette" class="fixed inset-0 bg-slate-900/20 dark:bg-black/60 backdrop-blur-xs"></div>
    <div class="relative z-10 w-full max-w-2xl rounded-2xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-2xl overflow-hidden">
      <div class="flex items-center gap-3 px-4 py-3 border-b border-slate-200/90 dark:border-zinc-800">
        <svg class="w-4 h-4 text-teal-600 dark:text-emerald-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-4.35-4.35m1.85-5.15a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input
          id="palette-search-input"
          type="search"
          value="${esc(state.paletteQuery)}"
          placeholder="Search ${esc(docsCountLabel)} official .md docs, capabilities, SDKs, or deprecated traps..."
          class="flex-1 bg-transparent text-sm text-slate-900 dark:text-zinc-100 placeholder-slate-400 dark:placeholder-zinc-500 focus:outline-none"
          autocomplete="off"
        />
        <button
          type="button"
          data-action="close-palette"
          class="rounded border border-slate-200/90 dark:border-zinc-800 bg-slate-50 hover:bg-slate-100 dark:bg-transparent px-2 py-0.5 font-mono text-[10px] text-slate-600 dark:text-zinc-400 cursor-pointer"
        >ESC</button>
      </div>

      <div id="palette-results-container" class="max-h-[62vh] overflow-y-auto divide-y divide-slate-100 dark:divide-zinc-800/80">
        ${renderPaletteResults(hits, state.paletteSelectedIndex)}
      </div>

      <div class="px-4 py-2 bg-slate-50 dark:bg-zinc-900/80 border-t border-slate-200/90 dark:border-zinc-800 flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-zinc-500">
        <span>↑↓ Navigate · Enter Open Doc · Shift+Enter Copy .md</span>
        <span>Cmd+K / /</span>
      </div>
    </div>
  </div>
  `;
}
