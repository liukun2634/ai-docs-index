import type { ApiPayload, ChangeEvent, ChangeKind, ChangesPayload } from '../types';
import type { FeedKindFilter, FeedWindowFilter, UiState } from '../state';
import { esc, extIcon, formatRelativeDate, formatShortDate } from '../utils/format';

const DAY_MS = 24 * 60 * 60 * 1000;

function kindBadge(kind: ChangeKind): { label: string; classes: string } {
  switch (kind) {
    case 'doc_added':
      return {
        label: 'Doc Added',
        classes:
          'bg-teal-50 text-teal-700 border-teal-200/90 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/30',
      };
    case 'doc_updated':
      return {
        label: 'Doc Updated',
        classes:
          'bg-sky-50 text-sky-700 border-sky-200/90 dark:bg-sky-500/10 dark:text-sky-300 dark:border-sky-500/30',
      };
    case 'doc_removed':
      return {
        label: 'Doc Removed',
        classes:
          'bg-rose-50 text-rose-700 border-rose-200/90 dark:bg-rose-500/10 dark:text-rose-300 dark:border-rose-500/30',
      };
    case 'sdk_release':
      return {
        label: 'SDK Release',
        classes:
          'bg-indigo-50 text-indigo-700 border-indigo-200/90 dark:bg-violet-500/10 dark:text-violet-300 dark:border-violet-500/30',
      };
    case 'curated_highlight':
      return {
        label: 'Architecture Guide',
        classes:
          'bg-amber-50 text-amber-800 border-amber-200/90 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/30',
      };
  }
}

function renderEventItem(ev: ChangeEvent, refMs: number): string {
  const badge = kindBadge(ev.kind);

  return `
  <article class="rounded-xl border border-slate-200/90 dark:border-zinc-800/90 bg-white dark:bg-zinc-900/60 hover:border-slate-300 dark:hover:border-zinc-700 p-4 shadow-2xs dark:shadow-none transition-colors flex flex-col justify-between gap-3">
    <div>
      <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium ${badge.classes}">
            ${esc(badge.label)}
          </span>
          <span class="inline-flex items-center rounded bg-slate-100 dark:bg-zinc-800 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-700 dark:text-zinc-200">
            ${esc(ev.providerName)}
          </span>
          ${
            ev.tag
              ? `<span class="font-mono text-[11px] text-teal-700 dark:text-emerald-400">${esc(ev.tag)}</span>`
              : ''
          }
        </div>
        <time
          datetime="${esc(ev.timestamp)}"
          title="${esc(ev.timestamp)}"
          class="font-mono text-[11px] text-slate-400 dark:text-zinc-500"
        >${
          ev.kind === 'curated_highlight'
            ? 'Core Spec'
            : `${esc(formatRelativeDate(ev.timestamp, refMs))} · ${esc(formatShortDate(ev.timestamp))}`
        }</time>
      </div>

      <h3 class="font-semibold text-sm text-slate-900 dark:text-zinc-100 leading-snug">
        <a href="${esc(ev.url)}" target="_blank" rel="noopener noreferrer" class="hover:text-teal-700 dark:hover:text-emerald-400 transition-colors">
          ${esc(ev.title)}${extIcon()}
        </a>
      </h3>

      <p class="mt-1.5 text-xs text-slate-600 dark:text-zinc-400 leading-relaxed line-clamp-2">
        ${esc(ev.summary)}
      </p>
    </div>

    <div class="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-zinc-800/70">
      <span class="font-mono text-[11px] text-slate-400 dark:text-zinc-500 truncate">
        ${esc(ev.repo || ev.section || 'Official Docs')}
      </span>
      <div class="flex items-center gap-1.5 shrink-0">
        ${
          ev.mdUrl
            ? `<button
                type="button"
                data-copy="${esc(ev.mdUrl)}"
                data-copy-label="Copied raw .md URL"
                class="rounded-md border border-teal-200/90 bg-teal-50 hover:bg-teal-100/80 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:hover:bg-emerald-500/20 px-2 py-0.5 font-mono text-[10px] text-teal-700 dark:text-emerald-300 cursor-pointer"
              >Copy .md</button>`
            : ''
        }
        <a
          href="${esc(ev.url)}"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center rounded-md border border-slate-200/90 dark:border-zinc-700 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors"
        >Open${extIcon('ml-0.5')}</a>
      </div>
    </div>
  </article>
  `;
}

export function renderChangesFeed(
  api: ApiPayload,
  changes: ChangesPayload,
  state: UiState,
  baseUrl: string,
): string {
  const refMs = Date.parse(changes.generatedAt) || Date.now();

  const kindTabs: Array<{ key: FeedKindFilter; label: string }> = [
    { key: 'all', label: 'All Activity' },
    { key: 'sdk_release', label: 'SDK Releases' },
    { key: 'docs', label: 'llms.txt Doc Diffs' },
    { key: 'curated_highlight', label: 'Architecture Guides' },
  ];

  const windowTabs: Array<{ key: FeedWindowFilter; label: string }> = [
    { key: '7d', label: '7d' },
    { key: '30d', label: '30d' },
    { key: 'all', label: 'All' },
  ];

  const filtered = changes.events.filter((ev) => {
    if (state.feedProvider !== 'all' && ev.providerId !== state.feedProvider) return false;

    if (state.feedKind === 'docs') {
      if (ev.kind !== 'doc_added' && ev.kind !== 'doc_updated' && ev.kind !== 'doc_removed') {
        return false;
      }
    } else if (state.feedKind !== 'all' && ev.kind !== state.feedKind) {
      return false;
    }

    if (state.feedWindow !== 'all' && ev.kind !== 'curated_highlight') {
      const days = state.feedWindow === '7d' ? 7 : 30;
      if (Date.parse(ev.timestamp) < refMs - days * DAY_MS) return false;
    }
    return true;
  });

  const visibleItems = filtered.slice(0, 18);

  return `
  <section id="feed" class="border-t border-slate-200/90 dark:border-zinc-800/80 bg-slate-100/65 dark:bg-zinc-900/20 py-10 scroll-mt-24 lg:scroll-mt-16">
    <div class="mx-auto max-w-[1440px] px-4 sm:px-6">
      <div class="flex flex-col xl:flex-row xl:items-end justify-between gap-4 mb-5">
        <div class="max-w-xl">
          <div class="text-xs font-mono uppercase tracking-wider text-indigo-700 dark:text-violet-400 font-semibold">
            Automated 12h Snapshot Diffs &amp; Releases
          </div>
          <h2 class="mt-1 text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-zinc-50">
            Newly Added Docs, Updates &amp; Canonical SDK Releases
          </h2>
          <p class="mt-1 text-xs sm:text-sm text-slate-600 dark:text-zinc-400">
            Diffed deterministically against <code class="font-mono text-xs">snapshots/*.json</code> every 12 hours. Subscribe via
            <a href="${esc(baseUrl)}feed.xml" target="_blank" rel="noopener" class="font-mono text-teal-700 dark:text-emerald-400 underline">feed.xml</a>
            or fetch
            <a href="${esc(baseUrl)}changes.json" target="_blank" rel="noopener" class="font-mono text-sky-700 dark:text-sky-400 underline">changes.json</a>.
          </p>
        </div>

        <div class="flex flex-wrap items-center xl:justify-end gap-2">
          <div class="flex flex-wrap gap-1 rounded-xl border border-slate-200/90 dark:border-zinc-800 bg-slate-100/90 dark:bg-zinc-900 p-1">
            ${kindTabs
              .map(
                (t) => `
              <button
                type="button"
                data-action="set-feed-kind"
                data-kind="${t.key}"
                class="rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  state.feedKind === t.key
                    ? 'bg-white text-teal-700 shadow-xs ring-1 ring-slate-200/90 font-semibold dark:bg-zinc-800 dark:text-emerald-300 dark:ring-zinc-700'
                    : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                }"
              >${esc(t.label)}</button>
            `,
              )
              .join('')}
          </div>

          <div class="inline-flex rounded-xl border border-slate-200/90 dark:border-zinc-800 bg-slate-100/90 dark:bg-zinc-900 p-1 font-mono text-xs">
            ${windowTabs
              .map(
                (w) => `
              <button
                type="button"
                data-action="set-feed-window"
                data-window="${w.key}"
                class="rounded-lg px-2.5 py-1 transition-colors cursor-pointer ${
                  state.feedWindow === w.key
                    ? 'bg-white text-teal-700 shadow-xs ring-1 ring-slate-200/90 font-semibold dark:bg-zinc-800 dark:text-emerald-300 dark:ring-zinc-700'
                    : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                }"
              >${esc(w.label)}</button>
            `,
              )
              .join('')}
          </div>

          <select
            data-action="set-feed-provider"
            aria-label="Filter feed by provider"
            class="rounded-xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-zinc-200 shadow-2xs dark:shadow-none cursor-pointer"
          >
            <option value="all" ${state.feedProvider === 'all' ? 'selected' : ''}>All Providers</option>
            ${api.providers
              .map(
                (p) =>
                  `<option value="${esc(p.id)}" ${state.feedProvider === p.id ? 'selected' : ''}>${esc(p.name)}</option>`,
              )
              .join('')}
          </select>
        </div>
      </div>

      ${
        visibleItems.length > 0
          ? `<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              ${visibleItems.map((ev) => renderEventItem(ev, refMs)).join('')}
            </div>`
          : `<div class="rounded-2xl border border-dashed border-slate-300 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/40 p-8 text-center">
              <p class="text-sm font-medium text-slate-700 dark:text-zinc-300">No events match this filter window yet.</p>
              <p class="mt-1 text-xs text-slate-500 dark:text-zinc-400">
                <code class="font-mono">llms.txt</code> doc diffs accumulate automatically as upstream providers add or revise pages between 12-hour snapshots. Try switching to <strong>All Activity</strong> or <strong>30d</strong>.
              </p>
            </div>`
      }
    </div>
  </section>
  `;
}
