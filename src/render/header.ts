import type { ApiPayload } from '../types';
import type { UiState } from '../state';
import { esc, formatNumber } from '../utils/format';

export function renderHeader(api: ApiPayload, state: UiState, baseUrl: string): string {
  const isDark = state.theme === 'dark';

  return `
  <header class="sticky top-0 z-30 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-white/85 dark:bg-zinc-950/85 backdrop-blur-md">
    <div class="mx-auto max-w-[1440px] px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
      <div class="flex items-center gap-5 min-w-0">
        <a href="#" class="flex items-center gap-2.5 font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 shrink-0">
          <span class="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-900 dark:bg-zinc-900 border border-zinc-700/80 text-emerald-400 font-mono text-xs font-bold">&gt;_</span>
          <span class="font-mono text-sm sm:text-base">ai-docs-index</span>
          <span class="hidden sm:inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 text-[11px] font-mono text-emerald-700 dark:text-emerald-300">
            <span class="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
            ${esc(formatNumber(api.stats.totalIndexedDocs))} .md
          </span>
        </a>

        <nav class="hidden lg:flex items-center gap-4 text-xs font-medium text-zinc-600 dark:text-zinc-400">
          <a href="#matrix" class="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors">Capability Matrix</a>
          <a href="#feed" class="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors">Live Diffs &amp; Releases</a>
          <a href="#sdks" class="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors">SDKs &amp; Traps</a>
          <a href="#skill" class="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors">Agent Skill</a>
        </nav>
      </div>

      <div class="flex items-center gap-2">
        <button
          type="button"
          data-action="open-palette"
          class="flex items-center gap-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100/70 dark:bg-zinc-900/80 hover:border-zinc-300 dark:hover:border-zinc-700 px-2.5 sm:px-3 py-1.5 text-xs text-zinc-500 dark:text-zinc-400 transition-colors cursor-pointer"
          aria-label="Search documentation index"
        >
          <svg class="w-3.5 h-3.5 text-zinc-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-4.35-4.35m1.85-5.15a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <span class="hidden md:inline">Search docs, SDKs, traps...</span>
          <span class="md:hidden">Search</span>
          <kbd class="hidden sm:inline-block rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 dark:text-zinc-300">/</kbd>
        </button>

        <a
          href="${esc(baseUrl)}api.json"
          target="_blank"
          rel="noopener"
          class="hidden sm:inline-flex items-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1.5 font-mono text-[11px] text-zinc-600 dark:text-zinc-300 hover:border-emerald-500/50 transition-colors"
          title="Static JSON API"
        >api.json</a>

        <a
          href="${esc(baseUrl)}feed.xml"
          target="_blank"
          rel="noopener"
          class="hidden sm:inline-flex items-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1.5 font-mono text-[11px] text-zinc-600 dark:text-zinc-300 hover:border-amber-500/50 transition-colors"
          title="Atom / RSS Feed"
        >RSS</a>

        <button
          type="button"
          data-action="toggle-theme"
          class="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors cursor-pointer"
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
          class="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 px-2.5 sm:px-3 py-1.5 text-xs font-medium hover:opacity-90 transition-opacity"
        >
          <svg class="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/>
          </svg>
          <span class="hidden sm:inline">Star on GitHub</span>
        </a>
      </div>
    </div>
  </header>
  `;
}
