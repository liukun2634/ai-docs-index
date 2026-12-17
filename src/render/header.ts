import type { ApiPayload } from '../types';
import type { UiState } from '../state';
import { esc, formatNumber } from '../utils/format';

export function renderHeader(api: ApiPayload, state: UiState, baseUrl: string): string {
  const isDark = state.theme === 'dark';

  return `
  <header class="sticky top-0 z-30 border-b border-slate-200/90 dark:border-zinc-800/80 bg-white/90 dark:bg-zinc-950/85 backdrop-blur-md shadow-2xs dark:shadow-none">
    <div class="mx-auto max-w-[1440px] px-4 sm:px-6 h-14 flex items-center justify-between gap-2.5">
      <div class="flex items-center gap-5 min-w-0">
        <a href="#" class="flex items-center gap-2 font-semibold tracking-tight text-slate-900 dark:text-zinc-100 shrink-0">
          <span class="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-teal-600 to-sky-600 text-white border border-teal-600/20 shadow-2xs dark:from-zinc-900 dark:to-zinc-900 dark:border-zinc-700/80 dark:text-emerald-400 font-mono text-xs font-bold">&gt;_</span>
          <span class="font-mono text-sm sm:text-base">ai-docs-index</span>
          <span class="hidden md:inline-flex items-center gap-1 rounded-full bg-teal-50 border border-teal-200/90 dark:bg-emerald-500/10 dark:border-emerald-500/25 px-2 py-0.5 text-[11px] font-mono text-teal-700 dark:text-emerald-300">
            <span class="h-1.5 w-1.5 rounded-full bg-teal-500 dark:bg-emerald-500"></span>
            ${esc(formatNumber(api.stats.totalIndexedDocs))} .md
          </span>
        </a>

        <nav aria-label="Primary navigation" class="hidden lg:flex items-center gap-4 text-xs font-medium text-slate-600 dark:text-zinc-400">
          <a href="#matrix" class="hover:text-teal-700 dark:hover:text-zinc-100 transition-colors">Capability Matrix</a>
          <a href="#feed" class="hover:text-teal-700 dark:hover:text-zinc-100 transition-colors">Live Diffs &amp; Releases</a>
          <a href="#sdks" class="hover:text-teal-700 dark:hover:text-zinc-100 transition-colors">SDKs &amp; Traps</a>
          <a href="#skill" class="hover:text-teal-700 dark:hover:text-zinc-100 transition-colors">Agent Skill</a>
        </nav>
      </div>

      <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          type="button"
          data-action="open-palette"
          class="flex items-center gap-2 rounded-lg border border-slate-200/90 dark:border-zinc-800 bg-slate-100/80 dark:bg-zinc-900/80 hover:bg-white hover:border-teal-400/70 dark:hover:border-zinc-700 px-2.5 sm:px-3 py-1.5 text-xs text-slate-600 dark:text-zinc-400 shadow-2xs dark:shadow-none transition-colors cursor-pointer"
          aria-label="Search documentation index"
        >
          <svg class="w-3.5 h-3.5 text-slate-400 dark:text-zinc-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-4.35-4.35m1.85-5.15a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <span class="hidden xl:inline">Search docs, SDKs, traps...</span>
          <span class="hidden sm:inline xl:hidden">Search</span>
          <kbd class="hidden sm:inline-block rounded border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-500 dark:text-zinc-300">/</kbd>
        </button>

        <a
          href="${esc(baseUrl)}llms.txt"
          target="_blank"
          rel="noopener"
          class="hidden md:inline-flex items-center rounded-lg border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1.5 font-mono text-[11px] text-teal-700 dark:text-emerald-300 hover:border-teal-400/80 hover:bg-teal-50/50 dark:hover:bg-zinc-800 shadow-2xs dark:shadow-none transition-colors"
          title="Machine-readable llms.txt index for coding agents"
        >llms.txt</a>

        <a
          href="${esc(baseUrl)}api.json"
          target="_blank"
          rel="noopener"
          class="hidden md:inline-flex items-center rounded-lg border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1.5 font-mono text-[11px] text-slate-700 dark:text-zinc-300 hover:border-sky-400/80 hover:text-sky-700 dark:hover:text-sky-300 shadow-2xs dark:shadow-none transition-colors"
          title="Static JSON API"
        >api.json</a>

        <a
          href="${esc(baseUrl)}feed.xml"
          target="_blank"
          rel="noopener"
          class="hidden md:inline-flex items-center rounded-lg border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1.5 font-mono text-[11px] text-slate-700 dark:text-zinc-300 hover:border-amber-400/80 hover:text-amber-700 dark:hover:text-amber-300 shadow-2xs dark:shadow-none transition-colors"
          title="Atom / RSS Feed"
        >RSS</a>

        <button
          type="button"
          data-action="toggle-theme"
          class="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-600 dark:text-zinc-300 hover:text-slate-900 hover:border-slate-300 dark:hover:border-zinc-700 shadow-2xs dark:shadow-none transition-colors cursor-pointer"
          title="${isDark ? 'Switch to light mode' : 'Switch to dark mode'}"
          aria-label="Toggle color theme"
        >
          ${
            isDark
              ? `<svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z"/></svg>`
              : `<svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M21.752 15.002A9.72 9.72 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z"/></svg>`
          }
        </button>

        <a
          href="${esc(api.repoUrl)}"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center gap-1.5 rounded-lg border border-amber-300/90 bg-gradient-to-b from-white to-amber-50/90 text-slate-800 hover:border-amber-400 hover:to-amber-100/75 shadow-2xs dark:border-amber-400/40 dark:from-zinc-900 dark:to-zinc-900 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800 px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap"
        >
          <svg class="w-3.5 h-3.5 text-amber-500 dark:text-amber-400 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 2.25l2.917 5.91 6.523.948-4.72 4.601 1.114 6.497L12 17.138l-5.834 3.068 1.114-6.497-4.72-4.601 6.523-.948L12 2.25z" />
          </svg>
          <span>Star on GitHub</span>
        </a>
      </div>
    </div>

    <nav
      aria-label="Mobile section jump strip"
      class="lg:hidden border-t border-slate-200/80 dark:border-zinc-800/80 bg-slate-50/95 dark:bg-zinc-900/60"
    >
      <div class="mx-auto max-w-[1440px] px-4 sm:px-6 py-1.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar text-xs font-medium text-slate-600 dark:text-zinc-300">
        <a href="#matrix" class="shrink-0 rounded-md px-2.5 py-1 hover:bg-white hover:text-teal-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-50 transition-colors">Capability Matrix</a>
        <a href="#feed" class="shrink-0 rounded-md px-2.5 py-1 hover:bg-white hover:text-teal-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-50 transition-colors">Live Diffs &amp; Releases</a>
        <a href="#sdks" class="shrink-0 rounded-md px-2.5 py-1 hover:bg-white hover:text-teal-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-50 transition-colors">SDKs &amp; Traps</a>
        <a href="#skill" class="shrink-0 rounded-md px-2.5 py-1 hover:bg-white hover:text-teal-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-50 transition-colors">Agent Skill</a>
      </div>
    </nav>
  </header>
  `;
}
