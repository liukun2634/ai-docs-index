import type { ApiPayload, ProviderApiRecord } from '../types';
import type { UiState } from '../state';
import { esc, extIcon, formatNumber } from '../utils/format';

export function renderDrawerResults(provider: ProviderApiRecord, state: UiState): string {
  const q = state.drawerQuery.trim().toLowerCase();
  const filtered = provider.docs.filter((doc) => {
    if (state.drawerSection !== 'all' && doc.section !== state.drawerSection) return false;
    if (!q) return true;
    return (
      doc.title.toLowerCase().includes(q) ||
      doc.section.toLowerCase().includes(q) ||
      (doc.description?.toLowerCase().includes(q) ?? false) ||
      doc.url.toLowerCase().includes(q)
    );
  });

  const shown = filtered.slice(0, 120);

  if (provider.docs.length === 0) {
    const curatedRows = [
      ...provider.highlights.map((h) => ({
        badge: h.category.replace('_', ' '),
        title: h.title,
        summary: h.summary,
        url: h.humanUrl,
        mdUrl: h.mdUrl ?? null,
      })),
      ...Object.entries(provider.capabilities)
        .filter(([, cap]) => Boolean(cap.humanUrl))
        .map(([key, cap]) => ({
          badge: key.replace('_', ' '),
          title: cap.label,
          summary: `Official ${provider.name} capability specification`,
          url: cap.humanUrl!,
          mdUrl: cap.mdUrl ?? null,
        })),
    ].filter((item) => {
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.badge.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q)
      );
    });

    if (curatedRows.length === 0) {
      return `<div class="p-6 text-center text-xs text-slate-500 dark:text-zinc-500 font-mono">No matching curated specs for "${esc(state.drawerQuery)}".</div>`;
    }

    return `
      <div class="px-4 py-2.5 text-[11px] font-mono text-slate-500 dark:text-zinc-400 border-b border-slate-100 dark:border-zinc-800/80 flex items-center justify-between gap-2 bg-slate-50/80 dark:bg-zinc-900/40">
        <span>Curated official specs (${curatedRows.length} entries)</span>
        <a href="${esc(provider.docsHomeUrl)}" target="_blank" rel="noopener noreferrer" class="text-teal-700 dark:text-emerald-400 hover:underline">Docs Home${extIcon()}</a>
      </div>
      <div class="divide-y divide-slate-100 dark:divide-zinc-800/80">
        ${curatedRows
          .map((item) => {
            const copyUrl = item.mdUrl || item.url;
            return `
            <div class="p-3.5 hover:bg-slate-50/80 dark:hover:bg-zinc-900/60 transition-colors flex items-start justify-between gap-3">
              <div class="min-w-0">
                <div class="text-[10px] font-mono uppercase text-slate-400 dark:text-zinc-500 mb-0.5">${esc(item.badge)}</div>
                <a
                  href="${esc(item.url)}"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="text-xs font-semibold text-slate-900 dark:text-zinc-100 hover:text-teal-700 dark:hover:text-emerald-400 break-words"
                >${esc(item.title)}${extIcon()}</a>
                <p class="mt-0.5 text-[11px] text-slate-500 dark:text-zinc-400 line-clamp-2">${esc(item.summary)}</p>
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  data-copy="${esc(copyUrl)}"
                  data-copy-label="${item.mdUrl ? 'Copied raw .md URL' : 'Copied doc URL'}"
                  class="rounded-md border px-2 py-1 font-mono text-[10px] cursor-pointer ${
                    item.mdUrl
                      ? 'border-teal-200/90 bg-teal-50 hover:bg-teal-100/80 text-teal-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:hover:bg-emerald-500/20 dark:text-emerald-300'
                      : 'border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800'
                  }"
                >${item.mdUrl ? 'Copy .md' : 'Copy URL'}</button>
              </div>
            </div>
            `;
          })
          .join('')}
      </div>
    `;
  }

  if (shown.length === 0) {
    return `<div class="p-6 text-center text-xs text-slate-500 dark:text-zinc-500 font-mono">No matching docs for "${esc(state.drawerQuery)}".</div>`;
  }

  return `
    <div class="px-4 py-2 text-[11px] font-mono text-slate-500 dark:text-zinc-400 border-b border-slate-100 dark:border-zinc-800/80 flex items-center justify-between bg-slate-50/60 dark:bg-transparent">
      <span>Showing ${shown.length} of ${formatNumber(filtered.length)} matching pages</span>
      ${provider.llmsTxt ? `<a href="${esc(provider.llmsTxt.url)}" target="_blank" rel="noopener" class="text-teal-700 dark:text-emerald-400 hover:underline">Raw llms.txt${extIcon()}</a>` : ''}
    </div>
    <div class="divide-y divide-slate-100 dark:divide-zinc-800/80">
      ${shown
        .map((doc) => {
          const copyUrl = doc.mdUrl || doc.url;
          return `
          <div class="p-3.5 hover:bg-slate-50/80 dark:hover:bg-zinc-900/60 transition-colors flex items-start justify-between gap-3">
            <div class="min-w-0">
              <div class="text-[10px] font-mono text-slate-400 dark:text-zinc-500 mb-0.5 truncate">${esc(doc.section)}</div>
              <a
                href="${esc(doc.url)}"
                target="_blank"
                rel="noopener noreferrer"
                class="text-xs font-semibold text-slate-900 dark:text-zinc-100 hover:text-teal-700 dark:hover:text-emerald-400 break-words"
              >${esc(doc.title)}${extIcon()}</a>
              ${
                doc.description
                  ? `<p class="mt-0.5 text-[11px] text-slate-500 dark:text-zinc-400 line-clamp-2">${esc(doc.description)}</p>`
                  : ''
              }
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                data-copy="${esc(copyUrl)}"
                data-copy-label="${doc.mdUrl ? 'Copied raw .md URL' : 'Copied doc URL'}"
                class="rounded-md border px-2 py-1 font-mono text-[10px] cursor-pointer ${
                  doc.mdUrl
                    ? 'border-teal-200/90 bg-teal-50 hover:bg-teal-100/80 text-teal-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:hover:bg-emerald-500/20 dark:text-emerald-300'
                    : 'border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800'
                }"
              >${doc.mdUrl ? 'Copy .md' : 'Copy URL'}</button>
            </div>
          </div>
          `;
        })
        .join('')}
    </div>
  `;
}

export function renderDocDrawer(api: ApiPayload, state: UiState): string {
  if (!state.drawerProviderId) return '';
  const provider = api.providers.find((p) => p.id === state.drawerProviderId);
  if (!provider) return '';

  const sectionCounts = new Map<string, number>();
  for (const d of provider.docs) {
    sectionCounts.set(d.section, (sectionCounts.get(d.section) ?? 0) + 1);
  }
  const topSections = Array.from(sectionCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20);

  return `
  <div class="fixed inset-0 z-40 flex justify-end">
    <div
      data-action="close-drawer"
      class="fixed inset-0 bg-slate-900/20 dark:bg-black/60 backdrop-blur-xs transition-opacity"
    ></div>
    <aside class="relative z-10 w-full max-w-2xl bg-white dark:bg-zinc-950 border-l border-slate-200/90 dark:border-zinc-800 h-full flex flex-col shadow-2xl">
      <div class="p-4 border-b border-slate-200/90 dark:border-zinc-800 flex items-center justify-between gap-3">
        <div>
          <div class="text-[11px] font-mono text-teal-700 dark:text-emerald-400 uppercase font-semibold">
            ${provider.indexedDocCount > 0 ? 'Synced llms.txt Catalog' : 'Curated Official Specs'}
          </div>
          <h3 class="text-base font-bold text-slate-900 dark:text-zinc-50">
            ${esc(provider.name)} ${
              provider.indexedDocCount > 0
                ? `(${formatNumber(provider.indexedDocCount)} .md pages)`
                : '(Capabilities & Guides)'
            }
          </h3>
        </div>
        <button
          type="button"
          data-action="close-drawer"
          class="rounded-lg border border-slate-200/90 dark:border-zinc-800 bg-slate-50 hover:bg-slate-100 dark:bg-transparent px-2.5 py-1 font-mono text-xs text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100 cursor-pointer"
        >ESC</button>
      </div>

      <div class="p-3.5 border-b border-slate-200/90 dark:border-zinc-800 flex flex-col sm:flex-row gap-2">
        <input
          id="drawer-search-input"
          type="search"
          value="${esc(state.drawerQuery)}"
          placeholder="Filter ${esc(provider.name)} pages by title, topic, or URL..."
          class="flex-1 rounded-lg border border-slate-200/90 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 px-3 py-1.5 text-xs text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-teal-500 dark:focus:border-emerald-500"
        />
        ${
          topSections.length > 1
            ? `<select
                data-action="set-drawer-section"
                aria-label="Filter by section"
                class="rounded-lg border border-slate-200/90 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 px-2.5 py-1.5 text-xs text-slate-700 dark:text-zinc-200 max-w-[220px]"
              >
                <option value="all" ${state.drawerSection === 'all' ? 'selected' : ''}>All Sections</option>
                ${topSections
                  .map(
                    ([sec, cnt]) =>
                      `<option value="${esc(sec)}" ${state.drawerSection === sec ? 'selected' : ''}>${esc(sec)} (${cnt})</option>`,
                  )
                  .join('')}
              </select>`
            : ''
        }
      </div>

      <div id="drawer-results-container" class="flex-1 overflow-y-auto">
        ${renderDrawerResults(provider, state)}
      </div>
    </aside>
  </div>
  `;
}
