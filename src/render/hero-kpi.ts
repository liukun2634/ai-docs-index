import type { ApiPayload, ChangesPayload } from '../types';
import type { UiState } from '../state';
import { esc, formatNumber, formatRelativeDate } from '../utils/format';

const HERO_QUICK_QUERIES = ['compaction', 'prompt caching', 'Assistants API', 'google-genai'] as const;

export function computeCapabilityLinkStats(api: ApiPayload): {
  mappedHumanLinks: number;
  rawMdMirrors: number;
} {
  let mappedHumanLinks = 0;
  let rawMdMirrors = 0;

  for (const provider of api.providers) {
    for (const col of api.capabilityColumns) {
      const entry = provider.capabilities[col.key];
      if (!entry) continue;
      if (entry.humanUrl) mappedHumanLinks += 1;
      if (entry.mdUrl) rawMdMirrors += 1;
    }
  }

  return { mappedHumanLinks, rawMdMirrors };
}

export function formatProviderActivityLabel(docCount: number, relCount: number): string {
  if (docCount > 0 && relCount > 0) {
    return `+${relCount} SDK ${relCount === 1 ? 'release' : 'releases'} · +${docCount} doc ${docCount === 1 ? 'diff' : 'diffs'}`;
  }
  if (relCount > 0) {
    return `+${relCount} SDK ${relCount === 1 ? 'release' : 'releases'}`;
  }
  if (docCount > 0) {
    return `+${docCount} doc ${docCount === 1 ? 'diff' : 'diffs'}`;
  }
  return 'Browse specs →';
}

export function renderHeroAndKpi(
  api: ApiPayload,
  changes: ChangesPayload,
  state: UiState,
): string {
  const is7d = state.velocityWindow === '7d';
  const maxVelocity = Math.max(
    1,
    ...changes.velocityByProvider.map((v) => (is7d ? v.total7d : v.total30d)),
  );
  const capStats = computeCapabilityLinkStats(api);

  const velocityItems = changes.velocityByProvider
    .map((v) => {
      const count = is7d ? v.total7d : v.total30d;
      const docCount = is7d ? v.docChanges7d : v.docChanges30d;
      const relCount = is7d ? v.releases7d : v.releases30d;
      const widthPct = count > 0 ? Math.max(12, Math.round((count / maxVelocity) * 100)) : 0;
      const activityLabel = formatProviderActivityLabel(docCount, relCount);

      return `
      <button
        type="button"
        data-action="open-drawer"
        data-provider="${esc(v.providerId)}"
        class="group text-left rounded-xl border border-slate-200/90 dark:border-zinc-800/90 bg-white dark:bg-zinc-900/70 hover:border-teal-400/80 dark:hover:border-emerald-400/40 p-3 shadow-2xs dark:shadow-none transition-all cursor-pointer"
        title="Browse ${esc(v.providerName)} indexed docs &amp; specs"
      >
        <div class="flex items-center justify-between gap-2 mb-2">
          <span class="font-semibold text-xs text-slate-900 dark:text-zinc-100 truncate group-hover:text-teal-700 dark:group-hover:text-emerald-400 transition-colors">
            ${esc(v.providerName)}
          </span>
          ${
            v.indexedDocs > 0
              ? `<span class="shrink-0 rounded-md border border-teal-200/90 bg-teal-50 dark:border-emerald-500/30 dark:bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-teal-700 dark:text-emerald-300">
                  ${esc(formatNumber(v.indexedDocs))} .md
                </span>`
              : `<span class="shrink-0 rounded-md border border-slate-200/90 dark:border-zinc-700/80 bg-slate-100 dark:bg-zinc-800/80 px-1.5 py-0.5 font-mono text-[10px] text-slate-500 dark:text-zinc-400">
                  Curated specs
                </span>`
          }
        </div>
        <div class="h-1.5 w-full rounded-full bg-slate-100 dark:bg-zinc-800 overflow-hidden mb-2">
          <div
            class="h-full rounded-full bg-gradient-to-r from-teal-500 to-sky-500 dark:from-emerald-500 dark:to-sky-400 transition-all"
            style="width: ${widthPct}%"
          ></div>
        </div>
        <div class="font-mono text-[11px] truncate ${
          count > 0
            ? 'text-teal-700 dark:text-emerald-400 font-medium'
            : 'text-slate-500 dark:text-zinc-400 group-hover:text-teal-700 dark:group-hover:text-emerald-400 transition-colors'
        }">
          ${esc(activityLabel)}
        </div>
      </button>
      `;
    })
    .join('');

  const quickChipsHtml = HERO_QUICK_QUERIES.map(
    (q) => `
      <button
        type="button"
        data-action="quick-search"
        data-query="${esc(q)}"
        class="rounded-full border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/80 hover:border-teal-400/80 hover:bg-teal-50/50 hover:text-teal-700 dark:hover:border-emerald-500/50 dark:hover:bg-zinc-800 dark:hover:text-emerald-300 px-2.5 py-0.5 font-mono text-[11px] text-slate-600 dark:text-zinc-300 shadow-2xs dark:shadow-none transition-colors cursor-pointer"
      >${esc(q)}</button>
    `,
  ).join('');

  const velocitySubtext =
    changes.windowSummary.docChanges30d > 0
      ? `${changes.windowSummary.releases7d} in 7d · ${changes.windowSummary.releases30d} in 30d · ${changes.windowSummary.docChanges30d} diffs`
      : `${changes.windowSummary.releases7d} in 7d · ${changes.windowSummary.releases30d} in 30d`;

  return `
  <section class="relative border-b border-slate-200/90 dark:border-zinc-800/80 bg-grid-subtle">
    <div class="mx-auto max-w-[1440px] px-4 sm:px-6 py-6 sm:py-8">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div class="lg:col-span-7">
          <div class="inline-flex flex-wrap items-center gap-2 rounded-full border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 px-3 py-1 text-[11px] font-mono text-slate-600 dark:text-zinc-300 shadow-2xs dark:shadow-none mb-3">
            <span class="inline-block h-2 w-2 rounded-full bg-teal-500 dark:bg-emerald-500"></span>
            <span>Synced ${esc(formatRelativeDate(api.generatedAt))}</span>
            <span class="text-slate-300 dark:text-zinc-700">·</span>
            <span>Zero Backend · YAML Registry + 12h GitHub Actions</span>
          </div>

          <h1 class="text-2xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-zinc-50 leading-tight">
            Official AI &amp; Agent Engineering Docs,
            <span class="text-transparent bg-clip-text bg-gradient-to-r from-teal-600 to-sky-600 dark:from-emerald-400 dark:to-sky-400">Indexed for Humans &amp; Coding Agents.</span>
          </h1>

          <p class="mt-2.5 text-sm sm:text-base text-slate-600 dark:text-zinc-400 max-w-2xl leading-relaxed">
            One zero-noise hub aggregating official <code class="font-mono text-xs px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200/80 text-slate-700 dark:bg-zinc-800 dark:border-zinc-700 dark:text-zinc-200">llms.txt</code> Markdown mirrors, cross-vendor capability jump links, SDK release velocity, and deprecated-package traps across model labs and agent harnesses.
          </p>

          <!-- Inline Hero Search Bar + Quick-Query Chips -->
          <div class="mt-4 max-w-2xl">
            <button
              type="button"
              data-action="open-palette"
              class="w-full flex items-center justify-between gap-3 rounded-xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 hover:border-teal-500/60 dark:hover:border-emerald-400/50 px-3.5 py-2.5 text-left shadow-2xs dark:shadow-none transition-all cursor-pointer group"
            >
              <span class="flex items-center gap-2.5 min-w-0">
                <svg class="w-4 h-4 text-teal-600 dark:text-emerald-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-4.35-4.35m1.85-5.15a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <span class="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 group-hover:text-slate-800 dark:group-hover:text-zinc-200 truncate transition-colors">
                  Search ${esc(formatNumber(api.stats.totalIndexedDocs))} official .md docs, SDKs, or deprecated traps...
                </span>
              </span>
              <span class="hidden sm:inline-flex items-center gap-1 shrink-0">
                <kbd class="rounded border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-500 dark:text-zinc-300">/</kbd>
                <kbd class="rounded border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-500 dark:text-zinc-300">⌘K</kbd>
              </span>
            </button>

            <div class="mt-2 flex flex-wrap items-center gap-1.5">
              <span class="text-[11px] font-mono text-slate-500 dark:text-zinc-400 mr-0.5">Quick jump:</span>
              ${quickChipsHtml}
            </div>
          </div>
        </div>

        <div class="lg:col-span-5 flex flex-col gap-2.5">
          <div class="rounded-xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-3 shadow-2xs dark:shadow-none">
            <div class="flex items-center justify-between gap-2 mb-1.5">
              <span class="text-[11px] font-mono uppercase tracking-wider text-teal-700 dark:text-emerald-400 font-semibold">
                1. Install Portable Agent Skill
              </span>
              <span class="text-[11px] text-slate-400 dark:text-zinc-400 font-mono">Claude Code · Copilot · Cursor · Codex</span>
            </div>
            <div class="flex items-center justify-between gap-2 rounded-lg bg-teal-50/60 dark:bg-zinc-950 text-slate-800 dark:text-zinc-100 px-3 py-2 font-mono text-xs border border-teal-200/80 dark:border-zinc-800">
              <code class="truncate select-all">${esc(api.skillInstall.npx)}</code>
              <button
                type="button"
                data-copy="${esc(api.skillInstall.npx)}"
                data-copy-label="Copied Skill install command"
                class="shrink-0 rounded-md bg-white hover:bg-teal-50 border border-teal-300/80 text-teal-700 shadow-2xs dark:shadow-none dark:bg-emerald-500/15 dark:hover:bg-emerald-500/25 dark:border-emerald-500/30 dark:text-emerald-300 px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer"
              >Copy</button>
            </div>
          </div>

          <div class="rounded-xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-3 shadow-2xs dark:shadow-none">
            <div class="flex items-center justify-between gap-2 mb-1.5">
              <span class="text-[11px] font-mono uppercase tracking-wider text-sky-700 dark:text-sky-400 font-semibold">
                2. Query Machine-Readable Index
              </span>
              <span class="text-[11px] text-slate-400 dark:text-zinc-400 font-mono">Static JSON · CORS-free</span>
            </div>
            <div class="flex items-center justify-between gap-2 rounded-lg bg-sky-50/60 dark:bg-zinc-950 text-slate-800 dark:text-zinc-100 px-3 py-2 font-mono text-xs border border-sky-200/80 dark:border-zinc-800">
              <code class="truncate select-all">${esc(api.skillInstall.apiCurl)}</code>
              <button
                type="button"
                data-copy="${esc(api.skillInstall.apiCurl)}"
                data-copy-label="Copied api.json curl command"
                class="shrink-0 rounded-md bg-white hover:bg-sky-50 border border-sky-300/80 text-sky-700 shadow-2xs dark:shadow-none dark:bg-sky-500/15 dark:hover:bg-sky-500/25 dark:border-sky-500/30 dark:text-sky-300 px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer"
              >Copy</button>
            </div>
          </div>
        </div>
      </div>

      <!-- KPI Bar -->
      <div class="mt-5 grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div class="rounded-xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/75 p-3.5 sm:p-4 shadow-2xs dark:shadow-none">
          <div class="text-xs text-slate-500 dark:text-zinc-400 font-medium">Indexed Official <code class="font-mono">.md</code> Docs</div>
          <div class="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span class="text-2xl sm:text-3xl font-bold font-mono text-slate-900 dark:text-zinc-50">${esc(formatNumber(api.stats.totalIndexedDocs))}</span>
            <span class="text-[11px] sm:text-xs font-mono text-teal-700 dark:text-emerald-400">${api.stats.providersWithLlmsTxt}/${api.stats.totalProviders} live llms.txt</span>
          </div>
        </div>

        <div class="rounded-xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/75 p-3.5 sm:p-4 shadow-2xs dark:shadow-none" title="Mapped human + raw .md capability links across ${api.stats.totalProviders} ecosystems">
          <div class="text-xs text-slate-500 dark:text-zinc-400 font-medium">Capability Jump Links</div>
          <div class="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span class="text-2xl sm:text-3xl font-bold font-mono text-slate-900 dark:text-zinc-50">${esc(formatNumber(capStats.mappedHumanLinks))}</span>
            <span class="text-[11px] sm:text-xs font-mono text-sky-700 dark:text-sky-400">${capStats.rawMdMirrors} raw .md · ${api.stats.totalProviders} ecosystems</span>
          </div>
        </div>

        <div class="rounded-xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/75 p-3.5 sm:p-4 shadow-2xs dark:shadow-none">
          <div class="text-xs text-slate-500 dark:text-zinc-400 font-medium">SDK &amp; Doc Velocity (30d)</div>
          <div class="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span class="text-2xl sm:text-3xl font-bold font-mono text-slate-900 dark:text-zinc-50">${esc(formatNumber(changes.windowSummary.totalEvents30d))}</span>
            <span class="text-[11px] sm:text-xs font-mono text-indigo-700 dark:text-violet-400">${esc(velocitySubtext)}</span>
          </div>
        </div>

        <div class="rounded-xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/75 p-3.5 sm:p-4 shadow-2xs dark:shadow-none">
          <div class="text-xs text-slate-500 dark:text-zinc-400 font-medium">Agent Guardrails</div>
          <div class="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span class="text-2xl sm:text-3xl font-bold font-mono text-slate-900 dark:text-zinc-50">${api.stats.totalCanonicalSdks}</span>
            <span class="text-[11px] sm:text-xs font-mono text-amber-700 dark:text-amber-400">canonical SDKs · ${api.stats.totalDeprecatedTraps} traps · ${api.stats.providersWithDocsMcp} Docs MCP</span>
          </div>
        </div>
      </div>

      <!-- Provider Catalogs & Velocity -->
      <div class="mt-4">
        <div class="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <div class="flex items-center gap-2">
            <h2 class="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-zinc-400 font-semibold">
              Provider Catalogs &amp; Velocity
            </h2>
            <span class="text-[11px] text-slate-400 dark:text-zinc-500 hidden sm:inline">
              — Click any provider to search its synced <code class="font-mono">.md</code> pages &amp; curated specs
            </span>
          </div>
          <div class="inline-flex rounded-xl border border-slate-200/90 dark:border-zinc-800 bg-slate-100/90 dark:bg-zinc-900 p-1 text-xs font-mono">
            <button
              type="button"
              data-action="set-velocity-window"
              data-window="7d"
              class="px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                is7d
                  ? 'bg-white text-teal-700 shadow-xs ring-1 ring-slate-200/90 font-semibold dark:bg-zinc-800 dark:text-emerald-300 dark:ring-zinc-700'
                  : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }"
            >7d</button>
            <button
              type="button"
              data-action="set-velocity-window"
              data-window="30d"
              class="px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                !is7d
                  ? 'bg-white text-teal-700 shadow-xs ring-1 ring-slate-200/90 font-semibold dark:bg-zinc-800 dark:text-emerald-300 dark:ring-zinc-700'
                  : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }"
            >30d</button>
          </div>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
          ${velocityItems}
        </div>
      </div>
    </div>
  </section>
  `;
}
