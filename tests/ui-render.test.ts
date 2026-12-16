import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { createInitialState } from '../src/state';
import { renderHeader } from '../src/render/header';
import {
  computeCapabilityLinkStats,
  formatProviderActivityLabel,
  renderHeroAndKpi,
} from '../src/render/hero-kpi';
import {
  collectColumnMdUrls,
  renderCapabilityMatrix,
} from '../src/render/capability-matrix';
import { buildSearchIndex, querySearchHits } from '../src/render/command-palette';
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
  it('defaults index.html theme script to dark mode when localStorage is unset', async () => {
    const html = await readFile(path.join(process.cwd(), 'index.html'), 'utf8');
    expect(html).toContain('<html lang="en" class="dark">');
    expect(html).toContain("var isDark = stored ? stored === 'dark' : true;");
    expect(html).not.toContain('prefers-color-scheme');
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
});
