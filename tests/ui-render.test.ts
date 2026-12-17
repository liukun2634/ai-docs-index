import { readFile } from 'node:fs/promises';
import path from 'node:path';
import YAML from 'yaml';
import { describe, expect, it } from 'vitest';
import {
  applyQuerySearchToState,
  createInitialState,
  serializeStateToSearch,
} from '../src/state';
import { renderHeader } from '../src/render/header';
import {
  computeCapabilityLinkStats,
  formatProviderActivityLabel,
  renderHeroAndKpi,
} from '../src/render/hero-kpi';
import {
  buildMatrixMarkdown,
  collectColumnMdUrls,
  renderCapabilityMatrix,
} from '../src/render/capability-matrix';
import { renderChangesFeed } from '../src/render/changes-feed';
import {
  AGENTS_MD_SNIPPET,
  buildTrapPrWarning,
  renderSdksAndSkillSection,
} from '../src/render/sdk-traps';
import { renderDocDrawer } from '../src/render/doc-drawer';
import {
  buildSearchIndex,
  querySearchHits,
  renderCommandPalette,
} from '../src/render/command-palette';
import { generateSelfLlmsTxt } from '../scripts/lib/llms-generator';
import { buildHeroBannerSvg } from '../scripts/lib/social-assets';
import type { ApiPayload, ChangesPayload } from '../src/types';

async function loadSnapshots(): Promise<{ api: ApiPayload; changes: ChangesPayload }> {
  const root = process.cwd();
  const [apiRaw, changesRaw] = await Promise.all([
    readFile(path.join(root, 'public', 'api.json'), 'utf8'),
    readFile(path.join(root, 'public', 'changes.json'), 'utf8'),
  ]);
  return {
    api: JSON.parse(apiRaw) as ApiPayload,
    changes: JSON.parse(changesRaw) as ChangesPayload,
  };
}

describe('Round 1 UI hierarchy, search cockpit, and capability matrix focus', () => {
  it('defaults index.html and state to Daylight Porcelain light theme with zero unprefixed dark surfaces', async () => {
    const [html, faviconSvg, heroSvg, { api, changes }] = await Promise.all([
      readFile(path.join(process.cwd(), 'index.html'), 'utf8'),
      readFile(path.join(process.cwd(), 'public', 'favicon.svg'), 'utf8'),
      readFile(path.join(process.cwd(), 'public', 'hero-banner.svg'), 'utf8'),
      loadSnapshots(),
    ]);

    expect(html).toContain('<html lang="en">');
    expect(html).not.toContain('<html lang="en" class="dark">');
    expect(html).toContain("var isDark = stored === 'dark';");
    expect(html).not.toContain('prefers-color-scheme');

    const state = createInitialState('');
    expect(state.theme).toBe('light');

    state.paletteOpen = true;
    state.drawerProviderId = 'openai';
    const hits = querySearchHits(buildSearchIndex(api), 'openai');

    const renderedSections = [
      html,
      renderHeader(api, state, '/ai-docs-index/'),
      renderHeroAndKpi(api, changes, state),
      renderCapabilityMatrix(api, state),
      renderChangesFeed(api, changes, state, '/ai-docs-index/'),
      renderSdksAndSkillSection(api, state, '/ai-docs-index/'),
      renderDocDrawer(api, state),
      renderCommandPalette(hits, state, api.stats.totalIndexedDocs),
    ].join('\n');

    // Extract all class="..." attributes and ensure zero unprefixed solid dark/black tokens exist
    const classMatches = [...renderedSections.matchAll(/class="([^"]*)"/g)];
    const forbiddenLightTokens = new Set([
      'bg-zinc-950',
      'bg-zinc-900',
      'bg-zinc-800',
      'bg-slate-950',
      'bg-slate-900',
      'bg-slate-800',
      'bg-black',
      'text-zinc-950',
    ]);

    const offendingTokens: string[] = [];
    for (const match of classMatches) {
      for (const token of match[1].split(/\s+/).filter(Boolean)) {
        if (token.startsWith('dark:')) continue;
        if (
          forbiddenLightTokens.has(token) ||
          token.startsWith('bg-black/') ||
          token.startsWith('bg-zinc-950/') ||
          token.startsWith('bg-zinc-900/') ||
          token.startsWith('bg-slate-950/')
        ) {
          offendingTokens.push(token);
        }
      }
    }
    expect(offendingTokens).toEqual([]);

    for (const darkHex of ['#09090b', '#000', '#121216', '#0c0c0f', '#0d0d11']) {
      expect(faviconSvg.toLowerCase()).not.toContain(darkHex);
      expect(heroSvg.toLowerCase()).not.toContain(darkHex);
    }
    expect(heroSvg.toLowerCase()).toContain('#f8fafc');
  });

  it('formats provider velocity labels without cryptic 0d/0r tokens', () => {
    expect(formatProviderActivityLabel(0, 0)).toBe('Browse specs →');
    expect(formatProviderActivityLabel(0, 10)).toBe('+10 SDK releases');
    expect(formatProviderActivityLabel(0, 1)).toBe('+1 SDK release');
    expect(formatProviderActivityLabel(3, 0)).toBe('+3 doc diffs');
    expect(formatProviderActivityLabel(2, 5)).toBe('+5 SDK releases · +2 doc diffs');
  });

  it('renders mobile jump strip, hero quick-search chips, and 4 distinct KPIs with real hits', async () => {
    const { api, changes } = await loadSnapshots();
    const state = createInitialState();

    const headerHtml = renderHeader(api, state, '/ai-docs-index/');
    expect(headerHtml).toContain('Star on GitHub');
    expect(headerHtml).toContain('href="#matrix"');
    expect(headerHtml).toContain('lg:hidden');

    const capStats = computeCapabilityLinkStats(api);
    expect(capStats.mappedHumanLinks).toBeGreaterThanOrEqual(70);
    expect(capStats.rawMdMirrors).toBeGreaterThanOrEqual(30);

    const heroHtml = renderHeroAndKpi(api, changes, state);
    expect(heroHtml).toContain('Capability Jump Links');
    expect(heroHtml).toContain('SDK &amp; Doc Velocity (30d)');
    expect(heroHtml).not.toMatch(/\b\d+d \/ \d+r\b/);

    const index = buildSearchIndex(api);
    for (const q of ['compaction', 'prompt caching', 'Assistants API', 'google-genai']) {
      expect(heroHtml).toContain(`data-action="quick-search"`);
      expect(heroHtml).toContain(`data-query="${q}"`);
      expect(querySearchHits(index, q).length, `hits for ${q}`).toBeGreaterThan(0);
    }
  });

  it('focuses a single capability pillar and builds newline-separated column .md copy payloads', async () => {
    const { api } = await loadSnapshots();
    const state = createInitialState();
    state.matrixCapability = 'compaction_context';
    state.matrixCategory = 'model_lab';

    const modelLabs = api.providers.filter((p) => p.category === 'model_lab');
    const expectedMdUrls = collectColumnMdUrls(modelLabs, 'compaction_context');
    expect(expectedMdUrls.length).toBeGreaterThan(0);

    const matrixHtml = renderCapabilityMatrix(api, state);
    expect(matrixHtml).toContain('All 7 Pillars');
    expect(matrixHtml).toContain('Copy all .md');
    // Only the focused Compaction column header should render, not unrelated columns
    expect(matrixHtml).toContain('Compaction / Context');
    expect(matrixHtml).not.toContain('Structured Outputs');
    expect(matrixHtml).toContain(expectedMdUrls.join('\n'));
  });

  it('eliminates bare ↗ emoji fallback, renders dynamic indexed doc counts, and dogfoods /llms.txt across 16 ecosystems', async () => {
    const { api, changes } = await loadSnapshots();
    expect(api.stats.totalProviders).toBe(16);
    expect(api.stats.totalIndexedDocs).toBeGreaterThanOrEqual(5000);

    const state = createInitialState();
    state.paletteOpen = true;
    const hits = querySearchHits(buildSearchIndex(api), 'mistral');
    expect(hits.length).toBeGreaterThan(0);

    const headerHtml = renderHeader(api, state, '/ai-docs-index/');
    const heroHtml = renderHeroAndKpi(api, changes, state);
    const matrixHtml = renderCapabilityMatrix(api, state);
    const feedHtml = renderChangesFeed(api, changes, state, '/ai-docs-index/');
    const sdkHtml = renderSdksAndSkillSection(api, state, '/ai-docs-index/');
    const paletteHtml = renderCommandPalette(hits, state, api.stats.totalIndexedDocs);

    const combinedHtml = [
      headerHtml,
      heroHtml,
      matrixHtml,
      feedHtml,
      sdkHtml,
      paletteHtml,
    ].join('\n');

    expect(combinedHtml).not.toContain('↗');
    expect(combinedHtml).not.toContain('3,300+');
    expect(heroHtml).toContain(
      `Search ${api.stats.totalIndexedDocs.toLocaleString('en-US')} official .md docs`,
    );
    expect(paletteHtml).toContain(
      `Search ${api.stats.totalIndexedDocs.toLocaleString('en-US')} official .md docs`,
    );
    expect(headerHtml).toContain('href="/ai-docs-index/llms.txt"');
    expect(sdkHtml).toContain('href="/ai-docs-index/llms.txt"');

    const llmsTxt = await readFile(path.join(process.cwd(), 'public', 'llms.txt'), 'utf8');
    expect(llmsTxt.replace(/\r\n/g, '\n')).toBe(generateSelfLlmsTxt(api));
    expect(llmsTxt).toContain('# ai-docs-index');
    expect(llmsTxt).toContain('https://liukun2634.github.io/ai-docs-index/api.json');
    expect(llmsTxt).toContain('GitHub Copilot');
    expect(llmsTxt).toContain('Mistral AI');
    expect(llmsTxt).toContain('Cloudflare Agents');
    expect(llmsTxt).toContain('PydanticAI');
  });

  it('round-trips deep-link URL query parameters cleanly and falls back safely on unknown values', () => {
    const defaultState = createInitialState('');
    expect(serializeStateToSearch(defaultState)).toBe('');

    const hydrated = createInitialState(
      '?cat=model_lab&cap=compaction_context&md=1&drawer=openai&q=prompt+caching&feed=sdk_release',
    );
    expect(hydrated.matrixCategory).toBe('model_lab');
    expect(hydrated.matrixCapability).toBe('compaction_context');
    expect(hydrated.matrixMdOnly).toBe(true);
    expect(hydrated.drawerProviderId).toBe('openai');
    expect(hydrated.paletteQuery).toBe('prompt caching');
    expect(hydrated.paletteOpen).toBe(true);
    expect(hydrated.feedKind).toBe('sdk_release');

    expect(serializeStateToSearch(hydrated)).toBe(
      '?cat=model_lab&cap=compaction_context&md=1&drawer=openai&q=prompt+caching&feed=sdk_release',
    );

    // Closing the search palette drops `q` from serialized URL
    hydrated.paletteOpen = false;
    expect(serializeStateToSearch(hydrated)).toBe(
      '?cat=model_lab&cap=compaction_context&md=1&drawer=openai&feed=sdk_release',
    );

    // Invalid params reset cleanly to defaults
    applyQuerySearchToState(hydrated, '?cat=unknown&cap=invalid&md=0&feed=nope');
    expect(serializeStateToSearch(hydrated)).toBe('');
  });

  it('generates GFM attribution tables, PR [!WARNING] notes, AGENTS.md snippet, and 1200x630 OG PNG', async () => {
    const { api } = await loadSnapshots();
    const state = createInitialState('?cat=model_lab&cap=mcp');

    const modelLabs = api.providers.filter((p) => p.category === 'model_lab');
    const mcpCols = api.capabilityColumns.filter((c) => c.key === 'mcp');
    const mdTable = buildMatrixMarkdown(modelLabs, mcpCols, api.repoUrl);

    expect(mdTable).toContain('| Ecosystem | MCP |');
    expect(mdTable).toContain('[**OpenAI**](https://developers.openai.com/api/docs)');
    expect(mdTable).toContain(
      '_Source: [ai-docs-index](https://github.com/liukun2634/ai-docs-index) — live official llms.txt & canonical SDK index_',
    );

    const matrixHtml = renderCapabilityMatrix(api, state);
    expect(matrixHtml).toContain('data-action="share-view"');
    expect(matrixHtml).toContain('Share View');
    expect(matrixHtml).toContain('Copy Markdown');

    const gemini = api.providers.find((p) => p.id === 'google-gemini')!;
    const prWarning = buildTrapPrWarning(gemini, gemini.deprecatedTraps[0], api.repoUrl);
    expect(prWarning).toContain('> [!WARNING]');
    expect(prWarning).toContain('**Deprecated SDK / API Trap (Google Gemini):**');
    expect(prWarning).toContain('via [ai-docs-index](https://github.com/liukun2634/ai-docs-index)');

    const sdkHtml = renderSdksAndSkillSection(api, state, '/ai-docs-index/');
    expect(sdkHtml).toContain('Copy PR Note');
    expect(sdkHtml).toContain('issues/new?template=add-provider.yml');
    expect(sdkHtml).toContain('Official AI &amp; Agent Docs Guardrail (ai-docs-index)');
    expect(AGENTS_MD_SNIPPET).toContain('https://liukun2634.github.io/ai-docs-index/llms.txt');

    // Verify 1200x630 PNG header + OpenGraph tags + valid GitHub Issue Form YAML
    const [pngBuf, svgRaw, indexHtml, addProviderYml, staleDocYml] = await Promise.all([
      readFile(path.join(process.cwd(), 'public', 'og-card.png')),
      readFile(path.join(process.cwd(), 'public', 'hero-banner.svg'), 'utf8'),
      readFile(path.join(process.cwd(), 'index.html'), 'utf8'),
      readFile(
        path.join(process.cwd(), '.github', 'ISSUE_TEMPLATE', 'add-provider.yml'),
        'utf8',
      ),
      readFile(
        path.join(process.cwd(), '.github', 'ISSUE_TEMPLATE', 'report-stale-doc.yml'),
        'utf8',
      ),
    ]);

    // PNG signature: 89 50 4E 47 0D 0A 1A 0A, IHDR width @ offset 16, height @ offset 20, colorType @ offset 25
    expect(pngBuf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe(true);
    expect(pngBuf.readUInt32BE(16)).toBe(1200);
    expect(pngBuf.readUInt32BE(20)).toBe(630);
    expect(svgRaw).toContain('viewBox="0 0 1200 630"');
    expect(svgRaw).toContain('<rect width="1200" height="630" rx="18" fill="#f8fafc"/>');

    const flatOgSvg = buildHeroBannerSvg(api, { rounded: false });
    expect(flatOgSvg).toContain('<rect width="1200" height="630" rx="0" fill="#f8fafc"/>');
    expect(flatOgSvg).not.toContain('width="1200" height="630" rx="18"');

    expect(indexHtml).toContain('property="og:image" content="https://liukun2634.github.io/ai-docs-index/og-card.png"');
    expect(indexHtml).toContain('name="twitter:card" content="summary_large_image"');
    expect(indexHtml).toContain('rel="canonical" href="https://liukun2634.github.io/ai-docs-index/"');

    const parsedAddForm = YAML.parse(addProviderYml) as { name: string; body: unknown[] };
    const parsedStaleForm = YAML.parse(staleDocYml) as { name: string; body: unknown[] };
    expect(parsedAddForm.name).toBeTruthy();
    expect(parsedAddForm.body.length).toBeGreaterThan(4);
    expect(parsedStaleForm.name).toBeTruthy();
    expect(parsedStaleForm.body.length).toBeGreaterThan(2);
  });
});
