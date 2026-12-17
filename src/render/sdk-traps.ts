import type { ApiPayload, DeprecatedTrap, ProviderApiRecord } from '../types';
import type { MatrixCategoryFilter, UiState } from '../state';
import { categoryBadgeMeta, esc, extIcon, formatNumber } from '../utils/format';

export const AGENTS_MD_SNIPPET = [
  '## Official AI & Agent Docs Guardrail (ai-docs-index)',
  '- Never guess LLM/Agent SDK imports from pretraining memory (avoid `google-generativeai`, OpenAI `Assistants API`, pre-v1 `MistralClient`, legacy MCP `/sse`, or `langchain` `AgentExecutor`).',
  '- Fetch live official `.md` mirrors, canonical SDKs & Docs MCP endpoints from: https://liukun2634.github.io/ai-docs-index/llms.txt',
  '- Machine-readable catalog (`5,700+` official `.md` docs): https://liukun2634.github.io/ai-docs-index/api.json',
].join('\n');

export function buildTrapPrWarning(
  provider: Pick<ProviderApiRecord, 'name' | 'docsHomeUrl'>,
  trap: DeprecatedTrap,
  repoUrl = 'https://github.com/liukun2634/ai-docs-index',
): string {
  const refUrl = trap.migrationUrl || provider.docsHomeUrl;
  return [
    '> [!WARNING]',
    `> **Deprecated SDK / API Trap (${provider.name}):** Avoid \`${trap.legacyTarget}\`.`,
    `> **Use instead:** ${trap.replacement} — ${trap.reason}`,
    `> Official ref: ${refUrl} · via [ai-docs-index](${repoUrl})`,
  ].join('\n');
}

function renderProviderSdkCard(provider: ProviderApiRecord, repoUrl: string): string {
  const catMeta = categoryBadgeMeta(provider.category);

  const sdksHtml = provider.canonicalSdks
    .map(
      (sdk) => `
      <div class="min-w-0 rounded-lg border border-emerald-200/80 bg-emerald-50/45 dark:border-emerald-500/20 dark:bg-emerald-500/[0.06] p-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-1.5 min-w-0">
            <span class="shrink-0 rounded bg-teal-100/80 dark:bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-teal-800 dark:text-emerald-300">
              ${esc(sdk.language)}
            </span>
            <a
              href="${esc(sdk.docsUrl)}"
              target="_blank"
              rel="noopener noreferrer"
              class="font-mono text-xs font-semibold text-slate-900 dark:text-zinc-100 hover:text-teal-700 dark:hover:text-emerald-400 break-words"
            >${esc(sdk.packageName)}${extIcon()}</a>
          </div>
          ${
            sdk.latestVersion
              ? `<span class="shrink-0 rounded-full border border-slate-200/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 py-0.5 font-mono text-[10px] text-slate-600 dark:text-zinc-300" title="Latest synced release">
                  ${esc(sdk.latestVersion)}
                </span>`
              : ''
          }
        </div>
        ${
          sdk.preferredApi
            ? `<div class="mt-1.5 text-[11px] font-mono text-slate-600 dark:text-zinc-300 [overflow-wrap:anywhere]">
                Preferred: <code class="text-teal-700 dark:text-emerald-300">${esc(sdk.preferredApi)}</code>
              </div>`
            : ''
        }
        <div class="mt-2 flex items-center justify-between gap-2 rounded-md bg-white dark:bg-zinc-950 text-slate-800 dark:text-zinc-200 px-2.5 py-1.5 font-mono text-[11px] border border-emerald-200/85 dark:border-zinc-800 shadow-2xs dark:shadow-none">
          <code class="truncate">${esc(sdk.installCmd)}</code>
          <button
            type="button"
            data-copy="${esc(sdk.installCmd)}"
            data-copy-label="Copied install command"
            class="shrink-0 rounded border border-emerald-200/90 bg-emerald-50 hover:bg-emerald-100/80 px-2 py-0.5 text-[10px] text-teal-700 font-medium dark:border-transparent dark:bg-transparent dark:px-0 dark:py-0 dark:text-emerald-400 dark:hover:text-emerald-300 cursor-pointer"
          >Copy</button>
        </div>
      </div>
    `,
    )
    .join('');

  const trapsHtml = provider.deprecatedTraps
    .map((trap) => {
      const prNote = buildTrapPrWarning(provider, trap, repoUrl);
      return `
      <div class="rounded-lg border ${
        trap.severity === 'critical'
          ? 'border-rose-200/90 bg-rose-50/55 dark:border-rose-500/30 dark:bg-rose-500/[0.08]'
          : 'border-amber-200/90 bg-amber-50/55 dark:border-amber-500/30 dark:bg-amber-500/[0.08]'
      } p-3">
        <div class="flex items-start justify-between gap-2">
          <div class="font-mono text-xs font-semibold ${
            trap.severity === 'critical'
              ? 'text-rose-700 dark:text-rose-300'
              : 'text-amber-800 dark:text-amber-300'
          }">
            ✕ Avoid: ${esc(trap.legacyTarget)}
          </div>
          <span class="shrink-0 rounded px-1.5 py-0.5 font-mono text-[9px] uppercase font-bold ${
            trap.severity === 'critical'
              ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
              : 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
          }">${esc(trap.severity)}</span>
        </div>
        <div class="mt-1.5 text-xs font-medium text-slate-900 dark:text-zinc-100">
          → ${esc(trap.replacement)}
        </div>
        <p class="mt-1 text-[11px] text-slate-600 dark:text-zinc-400 leading-relaxed">
          ${esc(trap.reason)}
        </p>
        <div class="mt-2.5 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-zinc-800/70">
          <div class="flex items-center gap-2">
            ${
              trap.migrationUrl
                ? `<a
                    href="${esc(trap.migrationUrl)}"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="font-mono text-[10px] text-slate-600 dark:text-zinc-300 underline hover:text-teal-700 dark:hover:text-emerald-400"
                  >Migration reference${extIcon()}</a>
                  ${
                    trap.migrationUrl.endsWith('.md')
                      ? `<button
                          type="button"
                          data-copy="${esc(trap.migrationUrl)}"
                          data-copy-label="Copied migration .md URL"
                          class="font-mono text-[10px] text-teal-700 dark:text-emerald-400 hover:underline cursor-pointer"
                        >Copy .md</button>`
                      : ''
                  }`
                : `<a
                    href="${esc(provider.docsHomeUrl)}"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="font-mono text-[10px] text-slate-500 dark:text-zinc-400 underline hover:text-teal-700 dark:hover:text-emerald-400"
                  >Official docs${extIcon()}</a>`
            }
          </div>
          <button
            type="button"
            data-copy="${esc(prNote)}"
            data-copy-label="Copied PR review warning (${esc(provider.name)})"
            class="inline-flex items-center gap-1 rounded border border-slate-200/95 dark:border-zinc-700 bg-white dark:bg-zinc-900/90 hover:border-amber-400 px-2 py-0.5 font-mono text-[10px] font-medium text-slate-700 dark:text-zinc-200 shadow-2xs dark:shadow-none transition-colors cursor-pointer"
            title="Copy GitHub [!WARNING] callout for PR code reviews or issues"
          >Copy PR Note</button>
        </div>
      </div>
    `;
    })
    .join('');

  return `
  <article class="rounded-2xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-5 flex flex-col gap-4 shadow-2xs dark:shadow-none">
    <div class="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 dark:border-zinc-800 pb-3.5">
      <div>
        <div class="flex flex-wrap items-center gap-2">
          <h3 class="text-base font-bold text-slate-900 dark:text-zinc-50">${esc(provider.name)}</h3>
          <span class="rounded border px-1.5 py-0.5 font-mono text-[10px] ${catMeta.classes}">
            ${esc(catMeta.label)}
          </span>
        </div>
        <p class="mt-1 text-xs text-slate-600 dark:text-zinc-400">${esc(provider.tagline)}</p>
      </div>

      <div class="flex flex-wrap items-center gap-1.5">
        ${
          provider.llmsTxt
            ? `<a
                href="${esc(provider.llmsTxt.url)}"
                target="_blank"
                rel="noopener noreferrer"
                class="rounded-lg border border-slate-200/90 dark:border-zinc-700 bg-slate-50/70 dark:bg-transparent px-2.5 py-1 font-mono text-[11px] text-slate-700 dark:text-zinc-300 hover:border-teal-400/80 transition-colors"
              >llms.txt${extIcon()}</a>`
            : ''
        }
        ${
          provider.indexedDocCount > 0
            ? `<button
                type="button"
                data-action="open-drawer"
                data-provider="${esc(provider.id)}"
                class="rounded-lg border border-teal-200/90 bg-teal-50 hover:bg-teal-100/80 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:hover:bg-emerald-500/20 px-2.5 py-1 font-mono text-[11px] text-teal-700 dark:text-emerald-300 cursor-pointer"
              >${esc(formatNumber(provider.indexedDocCount))} .md docs</button>`
            : ''
        }
      </div>
    </div>

    ${
      provider.docsMcpServer
        ? `<div class="rounded-xl border border-sky-200/90 bg-sky-50/70 dark:border-sky-500/25 dark:bg-sky-500/[0.06] px-3 py-2 flex flex-wrap items-center justify-between gap-2">
            <div class="text-xs">
              <span class="font-mono font-semibold text-sky-700 dark:text-sky-300">Official Docs MCP (${esc(provider.docsMcpServer.transport)}):</span>
              <code class="ml-1 font-mono text-[11px] text-slate-700 dark:text-zinc-200">${esc(provider.docsMcpServer.url)}</code>
            </div>
            <button
              type="button"
              data-copy="${esc(provider.docsMcpServer.installHint || provider.docsMcpServer.url)}"
              data-copy-label="Copied Docs MCP config"
              class="rounded-md border border-sky-200/90 bg-white hover:bg-sky-50 shadow-2xs dark:shadow-none dark:border-sky-500/30 dark:bg-sky-500/15 dark:hover:bg-sky-500/25 px-2 py-0.5 font-mono text-[10px] text-sky-700 dark:text-sky-200 cursor-pointer"
            >Copy MCP Setup</button>
          </div>`
        : ''
    }

    <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
      <div class="flex flex-col gap-2 min-w-0">
        <div class="text-[11px] font-mono uppercase tracking-wider text-teal-700 dark:text-emerald-400 font-semibold">
          ✓ Canonical SDKs &amp; Entrypoints
        </div>
        ${sdksHtml}
      </div>

      <div class="flex flex-col gap-2 min-w-0">
        <div class="text-[11px] font-mono uppercase tracking-wider text-rose-700 dark:text-rose-400 font-semibold">
          ⚠ Hallucination &amp; Deprecation Traps
        </div>
        ${trapsHtml}
      </div>
    </div>
  </article>
  `;
}

export function renderSdksAndSkillSection(
  api: ApiPayload,
  state: UiState,
  baseUrl: string,
): string {
  const catTabs: Array<{ key: MatrixCategoryFilter; label: string }> = [
    { key: 'all', label: 'All' },
    { key: 'model_lab', label: 'Model Labs' },
    { key: 'agent_harness', label: 'Agent Harnesses' },
    { key: 'protocol', label: 'Protocols' },
    { key: 'framework', label: 'Frameworks' },
  ];

  const filteredProviders = api.providers.filter(
    (p) => state.sdkCategory === 'all' || p.category === state.sdkCategory,
  );

  return `
  <section id="sdks" class="mx-auto max-w-[1440px] px-4 sm:px-6 py-10 scroll-mt-24 lg:scroll-mt-16">
    <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
      <div class="max-w-2xl">
        <div class="text-xs font-mono uppercase tracking-wider text-amber-700 dark:text-amber-400 font-semibold">
          Anti-Hallucination Reference Cards
        </div>
        <h2 class="mt-1 text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-zinc-50">
          Canonical SDKs vs. Deprecated Traps
        </h2>
        <p class="mt-1 text-xs sm:text-sm text-slate-600 dark:text-zinc-400">
          LLM pretraining cutoffs routinely hallucinate retired SDKs (<code class="font-mono text-xs">google-generativeai</code>, <code class="font-mono text-xs">Assistants API</code>, <code class="font-mono text-xs">AgentExecutor</code>). Verify exact packages and live release versions here.
        </p>
      </div>

      <div class="shrink-0 self-start lg:self-auto flex flex-wrap gap-1 rounded-xl border border-slate-200/90 dark:border-zinc-800 bg-slate-100/90 dark:bg-zinc-900 p-1">
        ${catTabs
          .map(
            (t) => `
          <button
            type="button"
            data-action="set-sdk-cat"
            data-cat="${t.key}"
            class="rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
              state.sdkCategory === t.key
                ? 'bg-white text-teal-700 shadow-xs ring-1 ring-slate-200/90 font-semibold dark:bg-zinc-800 dark:text-emerald-300 dark:ring-zinc-700'
                : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
            }"
          >${esc(t.label)}</button>
        `,
          )
          .join('')}
      </div>
    </div>

    <div class="grid grid-cols-1 xl:grid-cols-2 gap-4">
      ${filteredProviders.map((p) => renderProviderSdkCard(p, api.repoUrl)).join('')}
    </div>
  </section>

  <!-- Agent Skill & Open Registry Section -->
  <section id="skill" class="border-t border-slate-200/90 dark:border-zinc-800/80 bg-slate-100/65 dark:bg-zinc-900/30 py-10 scroll-mt-24 lg:scroll-mt-16">
    <div class="mx-auto max-w-[1440px] px-4 sm:px-6">
      <div class="rounded-2xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 sm:p-8 shadow-2xs dark:shadow-none">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div class="lg:col-span-7">
            <div class="inline-flex items-center gap-2 rounded-full bg-teal-50 border border-teal-200/90 dark:bg-emerald-500/10 dark:border-emerald-500/25 px-3 py-1 font-mono text-[11px] text-teal-700 dark:text-emerald-300 mb-3">
              skills/ai-docs-index/SKILL.md
            </div>
            <h2 class="text-xl sm:text-2xl font-bold text-slate-900 dark:text-zinc-50">
              Give Claude Code, Copilot, Cursor &amp; Codex Live Doc Superpowers
            </h2>
            <p class="mt-2 text-sm text-slate-600 dark:text-zinc-400 leading-relaxed">
              Install the portable <code class="font-mono text-xs">ai-docs-index</code> Agent Skill — or paste the 4-line guardrail snippet into your repo's <code class="font-mono text-xs">AGENTS.md</code> / <code class="font-mono text-xs">CLAUDE.md</code> — so coding agents stop guessing stale SDK signatures and fetch official <code class="font-mono text-xs">.md</code> mirrors directly.
            </p>
            <div class="mt-4 flex flex-wrap gap-2.5 text-xs font-mono">
              <a
                href="${esc(api.skillInstall.rawSkillUrl)}"
                target="_blank"
                rel="noopener noreferrer"
                class="rounded-lg border border-slate-200/90 dark:border-zinc-800 bg-slate-50 hover:bg-white dark:bg-zinc-900 px-3 py-1.5 text-slate-700 dark:text-zinc-200 hover:border-teal-400/80 transition-colors"
              >View Raw SKILL.md${extIcon()}</a>
              <a
                href="${esc(baseUrl)}llms.txt"
                target="_blank"
                rel="noopener noreferrer"
                class="rounded-lg border border-slate-200/90 dark:border-zinc-800 bg-slate-50 hover:bg-white dark:bg-zinc-900 px-3 py-1.5 text-slate-700 dark:text-zinc-200 hover:border-teal-400/80 transition-colors"
              >Browse /llms.txt${extIcon()}</a>
              <a
                href="${esc(baseUrl)}api.json"
                target="_blank"
                rel="noopener noreferrer"
                class="rounded-lg border border-slate-200/90 dark:border-zinc-800 bg-slate-50 hover:bg-white dark:bg-zinc-900 px-3 py-1.5 text-slate-700 dark:text-zinc-200 hover:border-sky-400/80 transition-colors"
              >Browse Static api.json${extIcon()}</a>
              <a
                href="${esc(api.repoUrl)}/issues/new?template=add-provider.yml"
                target="_blank"
                rel="noopener noreferrer"
                class="rounded-lg border border-teal-300/90 bg-teal-50 hover:bg-teal-100/80 dark:border-emerald-500/35 dark:bg-emerald-500/10 dark:hover:bg-emerald-500/20 px-3 py-1.5 text-teal-700 dark:text-emerald-300 font-medium transition-colors"
              >+ Submit Provider${extIcon()}</a>
              <a
                href="${esc(api.repoUrl)}/tree/main/providers"
                target="_blank"
                rel="noopener noreferrer"
                class="rounded-lg border border-slate-200/90 dark:border-zinc-800 bg-slate-50 hover:bg-white dark:bg-zinc-900 px-3 py-1.5 text-slate-700 dark:text-zinc-200 hover:border-indigo-400/80 dark:hover:border-violet-500/50 transition-colors"
              >+ Submit YAML PR${extIcon()}</a>
            </div>
          </div>

          <div class="lg:col-span-5 flex flex-col gap-3">
            <div class="rounded-xl bg-slate-50/95 dark:bg-zinc-950 border border-slate-200/95 dark:border-zinc-800 p-3.5 text-slate-800 dark:text-zinc-100 font-mono text-xs">
              <div class="flex items-center justify-between text-[11px] text-slate-500 dark:text-zinc-400 mb-1.5">
                <span># Universal Agent Skills CLI</span>
                <button
                  type="button"
                  data-copy="${esc(api.skillInstall.npx)}"
                  data-copy-label="Copied npx skills command"
                  class="rounded border border-teal-200/90 bg-white hover:bg-teal-50 px-2 py-0.5 text-[10px] text-teal-700 font-medium shadow-2xs dark:shadow-none dark:border-transparent dark:bg-transparent dark:px-0 dark:py-0 dark:text-emerald-400 dark:hover:text-emerald-300 cursor-pointer"
                >Copy</button>
              </div>
              <code class="block overflow-x-auto text-teal-800 dark:text-emerald-300 font-medium">${esc(api.skillInstall.npx)}</code>
            </div>

            <div class="rounded-xl bg-slate-50/95 dark:bg-zinc-950 border border-slate-200/95 dark:border-zinc-800 p-3.5 text-slate-800 dark:text-zinc-100 font-mono text-xs">
              <div class="flex items-center justify-between text-[11px] text-slate-500 dark:text-zinc-400 mb-1.5">
                <span># Direct curl install (~/.claude/skills)</span>
                <button
                  type="button"
                  data-copy="${esc(api.skillInstall.claudeCode)}"
                  data-copy-label="Copied curl install command"
                  class="rounded border border-sky-200/90 bg-white hover:bg-sky-50 px-2 py-0.5 text-[10px] text-sky-700 font-medium shadow-2xs dark:shadow-none dark:border-transparent dark:bg-transparent dark:px-0 dark:py-0 dark:text-sky-400 dark:hover:text-sky-300 cursor-pointer"
                >Copy</button>
              </div>
              <code class="block overflow-x-auto text-slate-700 dark:text-zinc-300 whitespace-nowrap">${esc(api.skillInstall.claudeCode)}</code>
            </div>
          </div>
        </div>

        <!-- Zero-Install Drop-in AGENTS.md / CLAUDE.md Snippet -->
        <div class="mt-6 pt-5 border-t border-slate-200/90 dark:border-zinc-800/80">
          <div class="rounded-xl bg-slate-50/95 dark:bg-zinc-950 border border-slate-200/95 dark:border-zinc-800 p-4 text-slate-800 dark:text-zinc-100 font-mono text-xs">
            <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-zinc-400 mb-2">
              <span># Zero-install drop-in snippet for <code class="rounded bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 px-1 py-0.5 text-slate-700 dark:text-zinc-200">AGENTS.md</code>, <code class="rounded bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 px-1 py-0.5 text-slate-700 dark:text-zinc-200">CLAUDE.md</code>, or <code class="rounded bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 px-1 py-0.5 text-slate-700 dark:text-zinc-200">.github/copilot-instructions.md</code></span>
              <button
                type="button"
                data-copy="${esc(AGENTS_MD_SNIPPET)}"
                data-copy-label="Copied AGENTS.md / CLAUDE.md guardrail snippet"
                class="rounded-md border border-teal-200/90 bg-white hover:bg-teal-50 px-2.5 py-0.5 text-teal-700 font-medium shadow-2xs dark:shadow-none dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:hover:bg-emerald-500/25 dark:text-emerald-300 cursor-pointer"
              >Copy Snippet</button>
            </div>
            <pre class="overflow-x-auto text-[11px] leading-relaxed text-slate-700 dark:text-zinc-300 whitespace-pre-wrap">${esc(AGENTS_MD_SNIPPET)}</pre>
          </div>
        </div>
      </div>
    </div>
  </section>

  <footer class="border-t border-slate-200/90 dark:border-zinc-800/80 bg-white/60 dark:bg-transparent py-8 text-xs text-slate-500 dark:text-zinc-400">
    <div class="mx-auto max-w-[1440px] px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
      <div class="flex flex-wrap items-center gap-2 font-mono">
        <span class="font-semibold text-slate-800 dark:text-zinc-200">ai-docs-index</span>
        <span>·</span>
        <span>MIT License</span>
        <span>·</span>
        <span>Zero Backend · Pure Static GitHub Pages</span>
      </div>
      <div class="flex flex-wrap items-center gap-4 font-mono">
        <a href="${esc(baseUrl)}llms.txt" target="_blank" rel="noopener" class="hover:text-teal-700 dark:hover:text-zinc-100">llms.txt</a>
        <a href="${esc(baseUrl)}api.json" target="_blank" rel="noopener" class="hover:text-teal-700 dark:hover:text-zinc-100">api.json</a>
        <a href="${esc(baseUrl)}changes.json" target="_blank" rel="noopener" class="hover:text-teal-700 dark:hover:text-zinc-100">changes.json</a>
        <a href="${esc(baseUrl)}feed.xml" target="_blank" rel="noopener" class="hover:text-teal-700 dark:hover:text-zinc-100">feed.xml</a>
        <a href="${esc(api.repoUrl)}/issues/new?template=add-provider.yml" target="_blank" rel="noopener noreferrer" class="hover:text-teal-700 dark:hover:text-zinc-100">Submit Provider${extIcon()}</a>
        <a href="${esc(api.repoUrl)}" target="_blank" rel="noopener noreferrer" class="hover:text-teal-700 dark:hover:text-zinc-100">GitHub${extIcon()}</a>
      </div>
    </div>
  </footer>
  `;
}
