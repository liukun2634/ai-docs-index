import type {
  ApiPayload,
  CapabilityColumnMeta,
  CapabilityEntry,
  CapabilityKey,
  CapabilityStatus,
  ProviderApiRecord,
} from '../types';
import type { MatrixCapabilityFilter, MatrixCategoryFilter, UiState } from '../state';
import { categoryBadgeMeta, esc, extIcon, formatNumber } from '../utils/format';

export function collectColumnMdUrls(
  providers: ProviderApiRecord[],
  capabilityKey: CapabilityKey,
): string[] {
  const seen = new Set<string>();
  const urls: string[] = [];

  for (const p of providers) {
    const mdUrl = p.capabilities[capabilityKey]?.mdUrl;
    if (mdUrl && !seen.has(mdUrl)) {
      seen.add(mdUrl);
      urls.push(mdUrl);
    }
  }

  return urls;
}

function escapeMdTableCell(text: string): string {
  return text.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim();
}

export function buildMatrixMarkdown(
  filteredProviders: ProviderApiRecord[],
  visibleColumns: CapabilityColumnMeta[],
  repoUrl = 'https://github.com/liukun2634/ai-docs-index',
): string {
  const header = `| Ecosystem | ${visibleColumns.map((col) => escapeMdTableCell(col.shortLabel)).join(' | ')} |`;
  const divider = `| --- | ${visibleColumns.map(() => '---').join(' | ')} |`;
  const rows = filteredProviders.map((provider) => {
    const providerCell = `[**${escapeMdTableCell(provider.name)}**](${provider.docsHomeUrl})`;
    const capCells = visibleColumns.map((col) => {
      const entry = provider.capabilities[col.key];
      if (!entry) return '—';
      const label = escapeMdTableCell(entry.label);
      const targetUrl = entry.mdUrl || entry.humanUrl;
      return targetUrl ? `[${label}](${targetUrl})` : label;
    });
    return `| ${providerCell} | ${capCells.join(' | ')} |`;
  });

  return [
    header,
    divider,
    ...rows,
    '',
    `_Source: [ai-docs-index](${repoUrl}) — live official llms.txt & canonical SDK index_`,
  ].join('\n');
}

function statusDotClass(status: CapabilityStatus): string {
  switch (status) {
    case 'supported':
      return 'bg-teal-500 dark:bg-emerald-500';
    case 'beta':
      return 'bg-amber-500';
    case 'via_integration':
      return 'bg-sky-500';
    case 'n/a':
      return 'bg-slate-300 dark:bg-zinc-500';
  }
}

function renderCellActions(entry: CapabilityEntry, providerName: string, capLabel: string): string {
  if (!entry.humanUrl) {
    return `<span class="text-[11px] font-mono text-slate-400 dark:text-zinc-500">N/A</span>`;
  }

  const hasMd = Boolean(entry.mdUrl);
  const copyTarget = entry.mdUrl || entry.humanUrl;

  return `
    <div class="mt-2 flex items-center gap-1.5">
      <a
        href="${esc(entry.humanUrl)}"
        target="_blank"
        rel="noopener noreferrer"
        class="inline-flex items-center gap-0.5 rounded-md border border-slate-200/90 dark:border-zinc-700/80 bg-slate-50 dark:bg-zinc-800/80 hover:bg-white hover:border-slate-300 dark:hover:border-zinc-600 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:text-zinc-200 transition-colors"
        title="Open official ${esc(providerName)} ${esc(capLabel)} docs"
      >
        <span>Doc</span>
        ${extIcon('ml-0.5')}
      </a>
      <button
        type="button"
        data-copy="${esc(copyTarget)}"
        data-copy-label="${hasMd ? `Copied raw .md URL (${providerName})` : `Copied doc URL (${providerName})`}"
        class="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] transition-colors cursor-pointer ${
          hasMd
            ? 'border-teal-200/90 bg-teal-50 hover:bg-teal-100/80 text-teal-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:hover:bg-emerald-500/20 dark:text-emerald-300'
            : 'border-slate-200/90 dark:border-zinc-800 bg-white hover:bg-slate-50 dark:bg-transparent dark:hover:bg-zinc-800 text-slate-500 dark:text-zinc-400'
        }"
        title="${hasMd ? `Copy raw Markdown URL: ${esc(entry.mdUrl)}` : 'No .md mirror published — copy canonical URL'}"
      >
        ${hasMd ? 'Copy .md' : 'Copy URL'}
      </button>
    </div>
  `;
}

function renderDesktopRow(
  provider: ProviderApiRecord,
  visibleColumns: CapabilityColumnMeta[],
): string {
  const catMeta = categoryBadgeMeta(provider.category);
  const isSingleColumn = visibleColumns.length === 1;

  const cells = visibleColumns
    .map((col) => {
      const entry = provider.capabilities[col.key];
      return `
      <td class="p-3.5 align-top border-l border-slate-100 dark:border-zinc-800/70 ${
        isSingleColumn ? 'w-full' : 'min-w-[190px]'
      }">
        <div class="flex items-start gap-1.5">
          <span class="mt-1.5 h-1.5 w-1.5 rounded-full shrink-0 ${statusDotClass(entry.status)}"></span>
          <span class="text-xs text-slate-700 dark:text-zinc-300 leading-snug">${esc(entry.label)}</span>
        </div>
        ${renderCellActions(entry, provider.name, col.shortLabel)}
      </td>
      `;
    })
    .join('');

  return `
  <tr class="border-t border-slate-200/80 dark:border-zinc-800/80 hover:bg-slate-50/75 dark:hover:bg-zinc-900/40 transition-colors">
    <th scope="row" class="sticky left-0 z-10 bg-white dark:bg-zinc-950 p-3.5 text-left align-top min-w-[230px] max-w-[260px] shadow-[1px_0_0_0_rgba(148,163,184,0.28)] dark:shadow-[1px_0_0_0_rgba(113,113,122,0.18)]">
      <div class="flex items-center justify-between gap-2">
        <a
          href="${esc(provider.docsHomeUrl)}"
          target="_blank"
          rel="noopener noreferrer"
          class="font-semibold text-sm text-slate-900 dark:text-zinc-100 hover:text-teal-700 dark:hover:text-emerald-400 transition-colors"
        >${esc(provider.name)}${extIcon()}</a>
      </div>
      <div class="mt-1.5 flex flex-wrap items-center gap-1.5">
        <span class="inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-mono ${catMeta.classes}">
          ${esc(catMeta.label)}
        </span>
        ${
          provider.docsMcpServer
            ? `<button
                type="button"
                data-copy="${esc(provider.docsMcpServer.url)}"
                data-copy-label="Copied ${esc(provider.name)} Docs MCP URL"
                class="inline-flex items-center rounded border border-sky-200/90 bg-sky-50 hover:bg-sky-100/80 dark:border-sky-500/30 dark:bg-sky-500/10 dark:hover:bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-mono text-sky-700 dark:text-sky-300 cursor-pointer"
                title="Copy official Docs MCP endpoint: ${esc(provider.docsMcpServer.url)}"
              >Docs MCP</button>`
            : ''
        }
      </div>
      <div class="mt-2 flex items-center gap-2">
        ${
          provider.indexedDocCount > 0
            ? `<button
                type="button"
                data-action="open-drawer"
                data-provider="${esc(provider.id)}"
                class="inline-flex items-center gap-1 text-[11px] font-mono text-teal-700 dark:text-emerald-400 hover:underline cursor-pointer"
              >Browse ${esc(formatNumber(provider.indexedDocCount))} .md docs →</button>`
            : provider.llmsTxt
              ? `<a href="${esc(provider.llmsTxt.url)}" target="_blank" rel="noopener" class="text-[11px] font-mono text-slate-500 dark:text-zinc-400 hover:underline">llms.txt${extIcon()}</a>`
              : `<button
                  type="button"
                  data-action="open-drawer"
                  data-provider="${esc(provider.id)}"
                  class="text-[11px] font-mono text-slate-500 dark:text-zinc-400 hover:text-teal-700 dark:hover:text-emerald-400 hover:underline cursor-pointer"
                >Curated specs →</button>`
        }
      </div>
    </th>
    ${cells}
  </tr>
  `;
}

function renderMobileCard(
  provider: ProviderApiRecord,
  visibleColumns: CapabilityColumnMeta[],
): string {
  const catMeta = categoryBadgeMeta(provider.category);
  const isSingleColumn = visibleColumns.length === 1;
  const capItems = visibleColumns
    .map((col) => {
      const entry = provider.capabilities[col.key];
      return `
      <div class="rounded-lg border border-slate-200/80 dark:border-zinc-800/80 bg-slate-50/75 dark:bg-zinc-900/50 p-2.5">
        <div class="flex items-center gap-1.5 text-[11px] font-mono font-semibold text-slate-500 dark:text-zinc-400">
          <span class="h-1.5 w-1.5 rounded-full ${statusDotClass(entry.status)}"></span>
          <span>${esc(col.shortLabel)}</span>
        </div>
        <div class="mt-1 text-xs text-slate-800 dark:text-zinc-200 leading-snug">${esc(entry.label)}</div>
        ${renderCellActions(entry, provider.name, col.shortLabel)}
      </div>
      `;
    })
    .join('');

  return `
  <article class="rounded-xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 shadow-2xs dark:shadow-none">
    <div class="flex items-start justify-between gap-2 mb-3">
      <div>
        <a href="${esc(provider.docsHomeUrl)}" target="_blank" rel="noopener" class="font-semibold text-base text-slate-900 dark:text-zinc-50">
          ${esc(provider.name)}${extIcon()}
        </a>
        <div class="mt-1 flex flex-wrap items-center gap-1.5">
          <span class="inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-mono ${catMeta.classes}">
            ${esc(catMeta.label)}
          </span>
          ${
            provider.docsMcpServer
              ? `<button type="button" data-copy="${esc(provider.docsMcpServer.url)}" data-copy-label="Copied Docs MCP URL" class="rounded border border-sky-200/90 bg-sky-50 dark:border-sky-500/30 dark:bg-sky-500/10 px-1.5 py-0.5 text-[10px] font-mono text-sky-700 dark:text-sky-300 cursor-pointer">Docs MCP</button>`
              : ''
          }
        </div>
      </div>
      ${
        provider.indexedDocCount > 0
          ? `<button
              type="button"
              data-action="open-drawer"
              data-provider="${esc(provider.id)}"
              class="rounded-lg border border-teal-200/90 bg-teal-50 dark:border-emerald-500/30 dark:bg-emerald-500/10 px-2.5 py-1 text-[11px] font-mono text-teal-700 dark:text-emerald-300 cursor-pointer"
            >${esc(formatNumber(provider.indexedDocCount))} .md</button>`
          : `<button
              type="button"
              data-action="open-drawer"
              data-provider="${esc(provider.id)}"
              class="rounded-lg border border-slate-200/90 dark:border-zinc-700/80 bg-slate-100 dark:bg-zinc-800/80 px-2.5 py-1 text-[11px] font-mono text-slate-600 dark:text-zinc-300 cursor-pointer"
            >Curated specs</button>`
      }
    </div>
    <div class="grid ${isSingleColumn ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'} gap-2">
      ${capItems}
    </div>
  </article>
  `;
}

export function renderCapabilityMatrix(api: ApiPayload, state: UiState): string {
  const categoryTabs: Array<{ key: MatrixCategoryFilter; label: string }> = [
    { key: 'all', label: `All (${api.providers.length})` },
    {
      key: 'model_lab',
      label: `Model Labs (${api.providers.filter((p) => p.category === 'model_lab').length})`,
    },
    {
      key: 'agent_harness',
      label: `Agent Harnesses (${api.providers.filter((p) => p.category === 'agent_harness').length})`,
    },
    {
      key: 'protocol',
      label: `Protocols (${api.providers.filter((p) => p.category === 'protocol').length})`,
    },
    {
      key: 'framework',
      label: `Frameworks (${api.providers.filter((p) => p.category === 'framework').length})`,
    },
  ];

  const capabilityPills: Array<{ key: MatrixCapabilityFilter; label: string }> = [
    { key: 'all', label: 'All 7 Pillars' },
    ...api.capabilityColumns.map((col) => ({ key: col.key, label: col.shortLabel })),
  ];

  const visibleColumns =
    state.matrixCapability === 'all'
      ? api.capabilityColumns
      : api.capabilityColumns.filter((col) => col.key === state.matrixCapability);

  const filteredProviders = api.providers.filter((p) => {
    if (state.matrixCategory !== 'all' && p.category !== state.matrixCategory) return false;
    if (state.matrixMdOnly) {
      const hasVisibleMd = visibleColumns.some((col) => Boolean(p.capabilities[col.key]?.mdUrl));
      if (!hasVisibleMd) return false;
    }
    return true;
  });

  const colHeaders = visibleColumns
    .map((col) => {
      const mdUrls = collectColumnMdUrls(filteredProviders, col.key);
      const copyPayload = mdUrls.join('\n');
      const copyLabel = `Copied ${mdUrls.length} ${col.shortLabel} .md URL${mdUrls.length === 1 ? '' : 's'}`;

      return `
      <th scope="col" class="p-3 text-left border-l border-slate-200/80 dark:border-zinc-800/80 ${
        visibleColumns.length === 1 ? 'w-full' : 'min-w-[190px]'
      }">
        <div class="flex items-center justify-between gap-2">
          <span class="font-mono text-xs font-semibold text-slate-900 dark:text-zinc-100">${esc(col.label)}</span>
          ${
            mdUrls.length > 0
              ? `<button
                  type="button"
                  data-copy="${esc(copyPayload)}"
                  data-copy-label="${esc(copyLabel)}"
                  class="shrink-0 inline-flex items-center gap-1 rounded border border-teal-200/90 bg-teal-50 hover:bg-teal-100/80 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:hover:bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[10px] font-medium text-teal-700 dark:text-emerald-300 transition-colors cursor-pointer"
                  title="Copy all ${mdUrls.length} raw .md URLs in ${esc(col.label)} (newline-separated)"
                >Copy all .md</button>`
              : `<span class="shrink-0 font-mono text-[10px] font-normal text-slate-400 dark:text-zinc-500">0 .md</span>`
          }
        </div>
        <div class="mt-0.5 text-[11px] font-normal text-slate-500 dark:text-zinc-400 ${
          visibleColumns.length === 1 ? '' : 'line-clamp-1'
        }" title="${esc(col.description)}">
          ${esc(col.description)}
        </div>
      </th>
    `;
    })
    .join('');

  const focusedSingleCol = visibleColumns.length === 1 ? visibleColumns[0] : null;
  const focusedSingleMdUrls = focusedSingleCol
    ? collectColumnMdUrls(filteredProviders, focusedSingleCol.key)
    : [];
  const matrixMarkdown = buildMatrixMarkdown(filteredProviders, visibleColumns, api.repoUrl);

  return `
  <section id="matrix" class="mx-auto max-w-[1440px] px-4 sm:px-6 py-9 scroll-mt-24 lg:scroll-mt-16">
    <div class="flex flex-col xl:flex-row xl:items-end justify-between gap-4 mb-4">
      <div class="max-w-xl">
        <div class="text-xs font-mono uppercase tracking-wider text-teal-700 dark:text-emerald-400 font-semibold">
          Cross-Vendor Engineering Jump Matrix
        </div>
        <h2 class="mt-1 text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-zinc-50">
          One-Click Official Docs &amp; Raw <code class="font-mono text-lg">.md</code> Mirrors
        </h2>
        <p class="mt-1 text-xs sm:text-sm text-slate-600 dark:text-zinc-400">
          Jump straight to the exact official spec page in your browser, or copy raw Markdown URLs directly into your coding agent prompt.
        </p>
      </div>

      <div class="flex flex-wrap items-center xl:justify-end gap-2">
        <div class="flex flex-wrap gap-1 rounded-xl border border-slate-200/90 dark:border-zinc-800 bg-slate-100/90 dark:bg-zinc-900 p-1">
          ${categoryTabs
            .map(
              (tab) => `
              <button
                type="button"
                data-action="set-matrix-cat"
                data-cat="${tab.key}"
                class="rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  state.matrixCategory === tab.key
                    ? 'bg-white text-teal-700 shadow-xs ring-1 ring-slate-200/90 font-semibold dark:bg-zinc-800 dark:text-emerald-300 dark:ring-zinc-700'
                    : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
                }"
              >${esc(tab.label)}</button>
            `,
            )
            .join('')}
        </div>

        <button
          type="button"
          data-action="toggle-matrix-md"
          class="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-mono shadow-2xs dark:shadow-none transition-colors cursor-pointer ${
            state.matrixMdOnly
              ? 'border-teal-300 bg-teal-50 text-teal-800 dark:border-emerald-500/50 dark:bg-emerald-500/15 dark:text-emerald-300'
              : 'border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 hover:border-slate-300'
          }"
        >
          <span class="h-2 w-2 rounded-full ${state.matrixMdOnly ? 'bg-teal-500 dark:bg-emerald-500' : 'bg-slate-400 dark:bg-zinc-400'}"></span>
          <span>Raw .md Mirrors Only</span>
        </button>

        <button
          type="button"
          data-action="share-view"
          class="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-teal-400/80 px-3 py-1.5 text-xs font-mono text-slate-700 dark:text-zinc-200 shadow-2xs dark:shadow-none transition-colors cursor-pointer"
          title="Copy deep-linked URL for the current filter view"
        >
          <svg class="w-3.5 h-3.5 text-teal-600 dark:text-emerald-400 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 9.5a3.5 3.5 0 0 0 5 0l2-2a3.5 3.5 0 0 0-5-5l-1 1"/><path d="M9.5 6.5a3.5 3.5 0 0 0-5 0l-2 2a3.5 3.5 0 0 0 5 5l1-1"/></svg>
          <span>Share View</span>
        </button>

        <button
          type="button"
          data-copy="${esc(matrixMarkdown)}"
          data-copy-label="Copied Markdown table (${filteredProviders.length} ecosystems)"
          class="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-sky-400/80 px-3 py-1.5 text-xs font-mono text-slate-700 dark:text-zinc-200 shadow-2xs dark:shadow-none transition-colors cursor-pointer"
          title="Copy visible matrix as a GitHub-Flavored Markdown table for PRs, issues, or docs"
        >
          <svg class="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2.5" width="12" height="11" rx="1.5"/><path d="M2 6.5h12M6.5 6.5v7"/></svg>
          <span>Copy Markdown</span>
        </button>
      </div>
    </div>

    <!-- Capability Pillar Focus Pills -->
    <div class="mb-3.5 flex items-center justify-between gap-3">
      <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
        <span class="shrink-0 text-[11px] font-mono text-slate-500 dark:text-zinc-400 mr-1">Focus pillar:</span>
        ${capabilityPills
          .map(
            (pill) => `
            <button
              type="button"
              data-action="set-matrix-cap"
              data-cap="${pill.key}"
              class="shrink-0 rounded-full border px-3 py-1 text-xs font-mono transition-colors cursor-pointer ${
                state.matrixCapability === pill.key
                  ? 'border-teal-600 bg-teal-600 text-white shadow-2xs dark:border-emerald-400 dark:bg-emerald-400 dark:text-zinc-950 font-semibold'
                  : 'border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-600 dark:text-zinc-300 hover:border-teal-400/80 hover:text-teal-700 dark:hover:border-emerald-500/50 shadow-2xs dark:shadow-none'
              }"
            >${esc(pill.label)}</button>
          `,
          )
          .join('')}
      </div>

      ${
        focusedSingleCol && focusedSingleMdUrls.length > 0
          ? `<button
              type="button"
              data-copy="${esc(focusedSingleMdUrls.join('\n'))}"
              data-copy-label="Copied ${focusedSingleMdUrls.length} ${esc(focusedSingleCol.shortLabel)} .md URLs"
              class="lg:hidden shrink-0 inline-flex items-center gap-1 rounded-lg border border-teal-200/90 bg-teal-50 hover:bg-teal-100/80 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:hover:bg-emerald-500/20 px-2.5 py-1 font-mono text-[11px] font-medium text-teal-700 dark:text-emerald-300 cursor-pointer"
            >Copy all .md (${focusedSingleMdUrls.length})</button>`
          : ''
      }
    </div>

    <!-- Legend -->
    <div class="flex flex-wrap items-center gap-4 text-[11px] font-mono text-slate-500 dark:text-zinc-400 mb-3">
      <span class="inline-flex items-center gap-1.5"><span class="h-2 w-2 rounded-full bg-teal-500 dark:bg-emerald-500"></span>Native Official Support</span>
      <span class="inline-flex items-center gap-1.5"><span class="h-2 w-2 rounded-full bg-sky-500"></span>Via Harness / Compatible SDK</span>
      <span class="inline-flex items-center gap-1.5"><span class="px-1.5 py-0.5 rounded bg-teal-50 border border-teal-200/90 text-teal-700 dark:bg-emerald-500/10 dark:border-emerald-500/30 dark:text-emerald-300">Copy .md</span>Verified Raw Markdown Endpoint</span>
    </div>

    ${
      filteredProviders.length === 0
        ? `<div class="rounded-2xl border border-dashed border-slate-300 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 p-8 text-center shadow-2xs dark:shadow-none">
            <p class="text-sm font-medium text-slate-700 dark:text-zinc-300">No providers match the active filter combination.</p>
            <p class="mt-1 text-xs text-slate-500 dark:text-zinc-400">Try disabling <strong>Raw .md Mirrors Only</strong> or selecting <strong>All 7 Pillars</strong>.</p>
          </div>`
        : `
          <!-- Desktop Matrix -->
          <div class="hidden lg:block rounded-2xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-950 overflow-x-auto shadow-2xs dark:shadow-none">
            <table class="w-full border-collapse">
              <thead>
                <tr class="bg-slate-50/95 dark:bg-zinc-900/80">
                  <th scope="col" class="sticky left-0 z-20 bg-slate-50 dark:bg-zinc-900 p-3.5 text-left font-mono text-xs font-semibold text-slate-700 dark:text-zinc-200 shadow-[1px_0_0_0_rgba(148,163,184,0.28)] dark:shadow-[1px_0_0_0_rgba(113,113,122,0.18)] min-w-[230px]">
                    Provider / Ecosystem
                  </th>
                  ${colHeaders}
                </tr>
              </thead>
              <tbody>
                ${filteredProviders.map((p) => renderDesktopRow(p, visibleColumns)).join('')}
              </tbody>
            </table>
          </div>

          <!-- Mobile / Tablet Cards -->
          <div class="grid lg:hidden grid-cols-1 gap-4">
            ${filteredProviders.map((p) => renderMobileCard(p, visibleColumns)).join('')}
          </div>
        `
    }
  </section>
  `;
}
