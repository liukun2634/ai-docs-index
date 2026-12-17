import './styles.css';

import type { ApiPayload, ChangesPayload } from './types';
import {
  applyQuerySearchToState,
  createInitialState,
  syncUrlFromState,
  type FeedKindFilter,
  type FeedWindowFilter,
  type MatrixCapabilityFilter,
  type MatrixCategoryFilter,
} from './state';
import { copyToClipboard } from './utils/clipboard';
import { renderHeader } from './render/header';
import { renderHeroAndKpi } from './render/hero-kpi';
import { renderCapabilityMatrix } from './render/capability-matrix';
import { renderChangesFeed } from './render/changes-feed';
import { renderSdksAndSkillSection } from './render/sdk-traps';
import { renderDocDrawer, renderDrawerResults } from './render/doc-drawer';
import {
  buildSearchIndex,
  querySearchHits,
  renderCommandPalette,
  renderPaletteResults,
  type SearchHit,
} from './render/command-palette';

const baseUrl = import.meta.env.BASE_URL || '/';

let apiData: ApiPayload | null = null;
let changesData: ChangesPayload | null = null;
let searchIndex: SearchHit[] = [];
let currentPaletteHits: SearchHit[] = [];
const state = createInitialState();

function renderApp(): void {
  const app = document.getElementById('app');
  if (!app || !apiData || !changesData) return;

  currentPaletteHits = state.paletteOpen
    ? querySearchHits(searchIndex, state.paletteQuery)
    : [];

  app.innerHTML = `
    <div class="min-h-screen flex flex-col">
      ${renderHeader(apiData, state, baseUrl)}
      <main class="flex-1">
        ${renderHeroAndKpi(apiData, changesData, state)}
        ${renderCapabilityMatrix(apiData, state)}
        ${renderChangesFeed(apiData, changesData, state, baseUrl)}
        ${renderSdksAndSkillSection(apiData, state, baseUrl)}
      </main>
    </div>
    <div id="overlay-root">
      ${renderDocDrawer(apiData, state)}
      ${renderCommandPalette(currentPaletteHits, state, apiData.stats.totalIndexedDocs)}
    </div>
  `;
  syncUrlFromState(state);
}

function renderOverlaysOnly(): void {
  const overlayRoot = document.getElementById('overlay-root');
  if (!overlayRoot || !apiData) return;

  currentPaletteHits = state.paletteOpen
    ? querySearchHits(searchIndex, state.paletteQuery)
    : [];

  overlayRoot.innerHTML = `
    ${renderDocDrawer(apiData, state)}
    ${renderCommandPalette(currentPaletteHits, state, apiData.stats.totalIndexedDocs)}
  `;
  syncUrlFromState(state);
}

function toggleTheme(): void {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.classList.toggle('dark', state.theme === 'dark');
  try {
    localStorage.setItem('ai-docs-index-theme', state.theme);
  } catch {
    // ignore storage errors
  }
  renderApp();
}

function openPalette(initialQuery?: string): void {
  if (typeof initialQuery === 'string') {
    state.paletteQuery = initialQuery;
  }
  state.paletteOpen = true;
  state.paletteSelectedIndex = 0;
  renderOverlaysOnly();
  const input = document.getElementById('palette-search-input') as HTMLInputElement | null;
  if (input) {
    input.focus();
    if (typeof initialQuery === 'string') {
      input.setSelectionRange(input.value.length, input.value.length);
    } else {
      input.select();
    }
  }
}

function closePalette(): void {
  if (!state.paletteOpen) return;
  state.paletteOpen = false;
  renderOverlaysOnly();
}

function openDrawer(providerId: string): void {
  state.drawerProviderId = providerId;
  state.drawerQuery = '';
  state.drawerSection = 'all';
  renderOverlaysOnly();
  const input = document.getElementById('drawer-search-input') as HTMLInputElement | null;
  input?.focus();
}

function closeDrawer(): void {
  if (!state.drawerProviderId) return;
  state.drawerProviderId = null;
  renderOverlaysOnly();
}

function attachGlobalListeners(): void {
  document.addEventListener('click', (e) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;

    const copyBtn = target.closest<HTMLElement>('[data-copy]');
    if (copyBtn) {
      e.preventDefault();
      const text = copyBtn.getAttribute('data-copy') || '';
      const label = copyBtn.getAttribute('data-copy-label') || 'Copied to clipboard';
      if (text) void copyToClipboard(text, label);
      return;
    }

    const actionEl = target.closest<HTMLElement>('[data-action]');
    if (!actionEl) return;
    const action = actionEl.getAttribute('data-action');

    switch (action) {
      case 'toggle-theme':
        toggleTheme();
        break;
      case 'open-palette':
        openPalette();
        break;
      case 'quick-search': {
        const query = actionEl.getAttribute('data-query') ?? '';
        openPalette(query);
        break;
      }
      case 'close-palette':
        closePalette();
        break;
      case 'open-drawer': {
        const pid = actionEl.getAttribute('data-provider');
        if (pid) openDrawer(pid);
        break;
      }
      case 'close-drawer':
        closeDrawer();
        break;
      case 'set-velocity-window': {
        const win = actionEl.getAttribute('data-window');
        if (win === '7d' || win === '30d') {
          state.velocityWindow = win;
          renderApp();
        }
        break;
      }
      case 'set-matrix-cat': {
        const cat = actionEl.getAttribute('data-cat') as MatrixCategoryFilter | null;
        if (cat) {
          state.matrixCategory = cat;
          renderApp();
        }
        break;
      }
      case 'set-matrix-cap': {
        const cap = actionEl.getAttribute('data-cap') as MatrixCapabilityFilter | null;
        if (cap) {
          state.matrixCapability = cap;
          renderApp();
        }
        break;
      }
      case 'toggle-matrix-md':
        state.matrixMdOnly = !state.matrixMdOnly;
        renderApp();
        break;
      case 'share-view':
        syncUrlFromState(state);
        if (typeof window !== 'undefined') {
          void copyToClipboard(window.location.href, 'Copied shareable view link');
        }
        break;
      case 'set-feed-kind': {
        const kind = actionEl.getAttribute('data-kind') as FeedKindFilter | null;
        if (kind) {
          state.feedKind = kind;
          renderApp();
        }
        break;
      }
      case 'set-feed-window': {
        const win = actionEl.getAttribute('data-window') as FeedWindowFilter | null;
        if (win) {
          state.feedWindow = win;
          renderApp();
        }
        break;
      }
      case 'set-sdk-cat': {
        const cat = actionEl.getAttribute('data-cat') as MatrixCategoryFilter | null;
        if (cat) {
          state.sdkCategory = cat;
          renderApp();
        }
        break;
      }
    }
  });

  document.addEventListener('change', (e) => {
    const target = e.target as HTMLSelectElement | null;
    if (!target) return;
    const action = target.getAttribute('data-action');
    if (action === 'set-feed-provider') {
      state.feedProvider = target.value;
      renderApp();
    } else if (action === 'set-drawer-section' && apiData && state.drawerProviderId) {
      state.drawerSection = target.value;
      const provider = apiData.providers.find((p) => p.id === state.drawerProviderId);
      const container = document.getElementById('drawer-results-container');
      if (provider && container) {
        container.innerHTML = renderDrawerResults(provider, state);
      }
    }
  });

  document.addEventListener('input', (e) => {
    const target = e.target as HTMLInputElement | null;
    if (!target) return;

    if (target.id === 'palette-search-input') {
      state.paletteQuery = target.value;
      state.paletteSelectedIndex = 0;
      syncUrlFromState(state);
      currentPaletteHits = querySearchHits(searchIndex, state.paletteQuery);
      const container = document.getElementById('palette-results-container');
      if (container) {
        container.innerHTML = renderPaletteResults(currentPaletteHits, state.paletteSelectedIndex);
      }
    } else if (target.id === 'drawer-search-input' && apiData && state.drawerProviderId) {
      state.drawerQuery = target.value;
      const provider = apiData.providers.find((p) => p.id === state.drawerProviderId);
      const container = document.getElementById('drawer-results-container');
      if (provider && container) {
        container.innerHTML = renderDrawerResults(provider, state);
      }
    }
  });

  document.addEventListener('keydown', (e) => {
    const activeTag = (document.activeElement as HTMLElement | null)?.tagName.toLowerCase();
    const isTypingField =
      activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select';

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (state.paletteOpen) closePalette();
      else openPalette();
      return;
    }

    if (e.key === '/' && !isTypingField && !state.paletteOpen) {
      e.preventDefault();
      openPalette();
      return;
    }

    if (e.key === 'Escape') {
      if (state.paletteOpen) {
        e.preventDefault();
        closePalette();
      } else if (state.drawerProviderId) {
        e.preventDefault();
        closeDrawer();
      }
      return;
    }

    if (state.paletteOpen && currentPaletteHits.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        state.paletteSelectedIndex =
          (state.paletteSelectedIndex + 1) % currentPaletteHits.length;
        const container = document.getElementById('palette-results-container');
        if (container) {
          container.innerHTML = renderPaletteResults(
            currentPaletteHits,
            state.paletteSelectedIndex,
          );
          container
            .querySelector(`[data-palette-idx="${state.paletteSelectedIndex}"]`)
            ?.scrollIntoView({ block: 'nearest' });
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        state.paletteSelectedIndex =
          (state.paletteSelectedIndex - 1 + currentPaletteHits.length) %
          currentPaletteHits.length;
        const container = document.getElementById('palette-results-container');
        if (container) {
          container.innerHTML = renderPaletteResults(
            currentPaletteHits,
            state.paletteSelectedIndex,
          );
          container
            .querySelector(`[data-palette-idx="${state.paletteSelectedIndex}"]`)
            ?.scrollIntoView({ block: 'nearest' });
        }
      } else if (e.key === 'Enter') {
        const selected = currentPaletteHits[state.paletteSelectedIndex];
        if (!selected) return;
        e.preventDefault();
        if (e.shiftKey && selected.mdUrl) {
          void copyToClipboard(selected.mdUrl, 'Copied raw .md URL');
        } else {
          window.open(selected.url, '_blank', 'noopener,noreferrer');
        }
      }
    }
  });

  window.addEventListener('popstate', () => {
    applyQuerySearchToState(state, window.location.search);
    if (
      apiData &&
      state.drawerProviderId &&
      !apiData.providers.some((p) => p.id === state.drawerProviderId)
    ) {
      state.drawerProviderId = null;
    }
    renderApp();
  });
}

async function bootstrap(): Promise<void> {
  attachGlobalListeners();

  try {
    const [apiRes, changesRes] = await Promise.all([
      fetch(`${baseUrl}api.json`),
      fetch(`${baseUrl}changes.json`),
    ]);

    if (!apiRes.ok || !changesRes.ok) {
      throw new Error(`HTTP ${apiRes.status} / ${changesRes.status}`);
    }

    const [apiJson, changesJson] = (await Promise.all([
      apiRes.json(),
      changesRes.json(),
    ])) as [ApiPayload, ChangesPayload];

    apiData = apiJson;
    changesData = changesJson;
    searchIndex = buildSearchIndex(apiJson);

    if (
      state.drawerProviderId &&
      !apiData.providers.some((p) => p.id === state.drawerProviderId)
    ) {
      state.drawerProviderId = null;
    }

    // Rewrite displayed apiCurl dynamically if served from custom host/Pages path
    if (typeof window !== 'undefined' && window.location.origin.startsWith('http')) {
      const liveApiUrl = new URL(`${baseUrl}api.json`, window.location.origin).toString();
      apiData.skillInstall.apiCurl = `curl -fsSL ${liveApiUrl} | jq '.stats'`;
    }

    renderApp();

    if (state.paletteOpen) {
      const input = document.getElementById('palette-search-input') as HTMLInputElement | null;
      if (input) {
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
      }
    } else if (!state.drawerProviderId && window.location.hash.length > 1) {
      const targetId = decodeURIComponent(window.location.hash.slice(1));
      document.getElementById(targetId)?.scrollIntoView();
    }
  } catch (err) {
    const app = document.getElementById('app');
    if (app) {
      const msg = err instanceof Error ? err.message : String(err);
      app.innerHTML = `
        <div class="min-h-screen flex items-center justify-center p-6">
          <div class="max-w-md rounded-2xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 p-6 font-mono text-xs text-rose-700 dark:text-rose-300 shadow-xs dark:shadow-none">
            <div class="font-bold text-sm mb-2">Failed to load index snapshot</div>
            <p>${msg.replace(/</g, '&lt;')}</p>
            <p class="mt-3 text-slate-500 dark:text-zinc-400">Run <code>npm run sync</code> locally to generate <code>public/api.json</code> and <code>public/changes.json</code>.</p>
          </div>
        </div>
      `;
    }
  }
}

void bootstrap();
