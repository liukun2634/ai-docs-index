import type { ApiPayload, ChangesPayload } from '../types';
import type { UiState } from '../state';
import { esc, formatNumber, formatRelativeDate } from '../utils/format';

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

  const velocityItems = changes.velocityByProvider
    .map((v) => {
      const count = is7d ? v.total7d : v.total30d;
      const docCount = is7d ? v.docChanges7d : v.docChanges30d;
      const relCount = is7d ? v.releases7d : v.releases30d;
      const widthPct = count > 0 ? Math.max(12, Math.round((count / maxVelocity) * 100)) : 0;

      return `
      <button
        type="button"
        data-action="open-drawer"
        data-provider="${esc(v.providerId)}"
        class="group text-left rounded-xl border border-zinc-200/80 dark:border-zinc-800/90 bg-white dark:bg-zinc-900/70 hover:border-emerald-500/50 dark:hover:border-emerald-400/40 p-3 transition-all cursor-pointer"
        title="Browse ${esc(v.providerName)} indexed docs &amp; releases"
      >
        <div class="flex items-center justify-between gap-2 mb-1.5">
          <span class="font-medium text-xs text-zinc-900 dark:text-zinc-100 truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
            ${esc(v.providerName)}
          </span>
          <span class="font-mono text-[11px] font-semibold ${
            count > 0
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-zinc-400 dark:text-zinc-500'
          }">
            ${count > 0 ? `+${count}` : '0'}
          </span>
        </div>
        <div class="h-1.5 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden mb-2">
          <div
            class="h-full rounded-full bg-gradient-to-r from-emerald-500 to-sky-400 transition-all"
            style="width: ${widthPct}%"
          ></div>
        </div>
        <div class="flex items-center justify-between text-[10px] font-mono text-zinc-500 dark:text-zinc-400">
          <span>${esc(formatNumber(v.indexedDocs))} .md</span>
          <span>${docCount}d / ${relCount}r</span>
        </div>
      </button>
      `;
    })
    .join('');

  return `
  <section class="relative border-b border-zinc-200/80 dark:border-zinc-800/80 bg-grid-subtle">
    <div class="mx-auto max-w-[1440px] px-4 sm:px-6 py-8 sm:py-11">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div class="lg:col-span-7">
          <div class="inline-flex flex-wrap items-center gap-2 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white/90 dark:bg-zinc-900/90 px-3 py-1 text-[11px] font-mono text-zinc-600 dark:text-zinc-300 mb-4">
            <span class="inline-block h-2 w-2 rounded-full bg-emerald-500"></span>
            <span>Synced ${esc(formatRelativeDate(api.generatedAt))}</span>
            <span class="text-zinc-300 dark:text-zinc-700">·</span>
            <span>Zero Backend · YAML Registry + 12h GitHub Actions</span>
          </div>

          <h1 class="text-2xl sm:text-4xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 leading-tight">
            Official AI &amp; Agent Engineering Docs,
            <span class="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-sky-500 dark:from-emerald-400 dark:to-sky-400">Indexed for Humans &amp; Coding Agents.</span>
          </h1>

          <p class="mt-3 text-sm sm:text-base text-zinc-600 dark:text-zinc-400 max-w-2xl leading-relaxed">
            One zero-noise hub aggregating official <code class="font-mono text-xs px-1.5 py-0.5 rounded bg-zinc-200/70 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200">llms.txt</code> Markdown mirrors, cross-vendor capability jump links, SDK release velocity, and deprecated-package traps across model labs and agent harnesses.
          </p>
        </div>

        <div class="lg:col-span-5 flex flex-col gap-2.5">
          <div class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-3 shadow-xs">
            <div class="flex items-center justify-between gap-2 mb-1.5">
              <span class="text-[11px] font-mono uppercase tracking-wider text-emerald-600 dark:text-emerald-400 font-semibold">
                1. Install Portable Agent Skill
              </span>
              <span class="text-[11px] text-zinc-400 font-mono">Claude Code · Copilot · Cursor · Codex</span>
            </div>
            <div class="flex items-center justify-between gap-2 rounded-lg bg-zinc-950 text-zinc-100 px-3 py-2 font-mono text-xs border border-zinc-800">
              <code class="truncate select-all">${esc(api.skillInstall.npx)}</code>
              <button
                type="button"
                data-copy="${esc(api.skillInstall.npx)}"
                data-copy-label="Copied Skill install command"
                class="shrink-0 rounded-md bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer"
              >Copy</button>
            </div>
          </div>

          <div class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-3 shadow-xs">
            <div class="flex items-center justify-between gap-2 mb-1.5">
              <span class="text-[11px] font-mono uppercase tracking-wider text-sky-600 dark:text-sky-400 font-semibold">
                2. Query Machine-Readable Index
              </span>
              <span class="text-[11px] text-zinc-400 font-mono">Static JSON · CORS-free</span>
            </div>
            <div class="flex items-center justify-between gap-2 rounded-lg bg-zinc-950 text-zinc-100 px-3 py-2 font-mono text-xs border border-zinc-800">
              <code class="truncate select-all">${esc(api.skillInstall.apiCurl)}</code>
              <button
                type="button"
                data-copy="${esc(api.skillInstall.apiCurl)}"
                data-copy-label="Copied api.json curl command"
                class="shrink-0 rounded-md bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer"
              >Copy</button>
            </div>
          </div>
        </div>
      </div>

      <!-- KPI Bar -->
      <div class="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div class="rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-white/90 dark:bg-zinc-900/75 p-4">
          <div class="text-xs text-zinc-500 dark:text-zinc-400 font-medium">Indexed Official <code class="font-mono">.md</code> Docs</div>
          <div class="mt-1 flex items-baseline gap-2">
            <span class="text-2xl sm:text-3xl font-bold font-mono text-zinc-950 dark:text-zinc-50">${esc(formatNumber(api.stats.totalIndexedDocs))}</span>
            <span class="text-xs font-mono text-emerald-600 dark:text-emerald-400">${api.stats.providersWithLlmsTxt}/${api.stats.totalProviders} live llms.txt</span>
          </div>
        </div>

        <div class="rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-white/90 dark:bg-zinc-900/75 p-4">
          <div class="text-xs text-zinc-500 dark:text-zinc-400 font-medium">7-Day Velocity (Diffs + SDKs)</div>
          <div class="mt-1 flex items-baseline gap-2">
            <span class="text-2xl sm:text-3xl font-bold font-mono text-zinc-950 dark:text-zinc-50">${esc(formatNumber(changes.windowSummary.totalEvents7d))}</span>
            <span class="text-xs font-mono text-zinc-500 dark:text-zinc-400">${changes.windowSummary.docChanges7d} docs · ${changes.windowSummary.releases7d} releases</span>
          </div>
        </div>

        <div class="rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-white/90 dark:bg-zinc-900/75 p-4">
          <div class="text-xs text-zinc-500 dark:text-zinc-400 font-medium">30-Day Velocity (Diffs + SDKs)</div>
          <div class="mt-1 flex items-baseline gap-2">
            <span class="text-2xl sm:text-3xl font-bold font-mono text-zinc-950 dark:text-zinc-50">${esc(formatNumber(changes.windowSummary.totalEvents30d))}</span>
            <span class="text-xs font-mono text-zinc-500 dark:text-zinc-400">${changes.windowSummary.docChanges30d} docs · ${changes.windowSummary.releases30d} releases</span>
          </div>
        </div>

        <div class="rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-white/90 dark:bg-zinc-900/75 p-4">
          <div class="text-xs text-zinc-500 dark:text-zinc-400 font-medium">Agent Guardrails</div>
          <div class="mt-1 flex items-baseline gap-2">
            <span class="text-2xl sm:text-3xl font-bold font-mono text-zinc-950 dark:text-zinc-50">${api.stats.totalCanonicalSdks}</span>
            <span class="text-xs font-mono text-amber-600 dark:text-amber-400">SDKs · ${api.stats.totalDeprecatedTraps} traps · ${api.stats.providersWithDocsMcp} Docs MCP</span>
          </div>
        </div>
      </div>

      <!-- Provider Velocity Breakdown -->
      <div class="mt-5">
        <div class="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <div class="flex items-center gap-2">
            <h2 class="text-xs font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400 font-semibold">
              Provider Velocity &amp; Indexed Catalogs
            </h2>
            <span class="text-[11px] text-zinc-400 dark:text-zinc-500 hidden sm:inline">
              — Click any provider to search its synced <code class="font-mono">.md</code> pages
            </span>
          </div>
          <div class="inline-flex rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-0.5 text-xs font-mono">
            <button
              type="button"
              data-action="set-velocity-window"
              data-window="7d"
              class="px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                is7d
                  ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 font-medium'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
              }"
            >7d</button>
            <button
              type="button"
              data-action="set-velocity-window"
              data-window="30d"
              class="px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                !is7d
                  ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 font-medium'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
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
