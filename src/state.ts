import type { CapabilityKey, ProviderCategory } from './types';

export type MatrixCategoryFilter = 'all' | ProviderCategory;
export type MatrixCapabilityFilter = 'all' | CapabilityKey;
export type FeedKindFilter = 'all' | 'docs' | 'sdk_release' | 'curated_highlight';
export type FeedWindowFilter = '7d' | '30d' | 'all';

const VALID_CATEGORIES = new Set<ProviderCategory>([
  'model_lab',
  'agent_harness',
  'protocol',
  'framework',
]);

const VALID_CAPABILITIES = new Set<CapabilityKey>([
  'prompt_caching',
  'tool_calling',
  'structured_outputs',
  'agents_subagents',
  'compaction_context',
  'mcp',
  'evals',
]);

const VALID_FEED_KINDS = new Set<Exclude<FeedKindFilter, 'all'>>([
  'docs',
  'sdk_release',
  'curated_highlight',
]);

export interface UiState {
  theme: 'dark' | 'light';
  matrixCategory: MatrixCategoryFilter;
  matrixCapability: MatrixCapabilityFilter;
  matrixMdOnly: boolean;
  velocityWindow: '7d' | '30d';
  feedKind: FeedKindFilter;
  feedWindow: FeedWindowFilter;
  feedProvider: string;
  sdkCategory: MatrixCategoryFilter;
  sdkFilterText: string;
  drawerProviderId: string | null;
  drawerQuery: string;
  drawerSection: string;
  paletteOpen: boolean;
  paletteQuery: string;
  paletteSelectedIndex: number;
}

export function applyQuerySearchToState(state: UiState, search: string): UiState {
  const raw = search.startsWith('?') ? search.slice(1) : search;
  const params = new URLSearchParams(raw);

  const cat = params.get('cat');
  state.matrixCategory =
    cat && VALID_CATEGORIES.has(cat as ProviderCategory) ? (cat as ProviderCategory) : 'all';

  const cap = params.get('cap');
  state.matrixCapability =
    cap && VALID_CAPABILITIES.has(cap as CapabilityKey) ? (cap as CapabilityKey) : 'all';

  const md = params.get('md');
  state.matrixMdOnly = md === '1' || md === 'true';

  const drawer = params.get('drawer')?.trim() ?? '';
  state.drawerProviderId = drawer.length > 0 ? drawer : null;
  state.drawerQuery = '';
  state.drawerSection = 'all';

  const q = params.get('q')?.trim() ?? '';
  state.paletteQuery = q;
  state.paletteOpen = q.length > 0;
  state.paletteSelectedIndex = 0;

  const feed = params.get('feed');
  state.feedKind =
    feed && VALID_FEED_KINDS.has(feed as Exclude<FeedKindFilter, 'all'>)
      ? (feed as Exclude<FeedKindFilter, 'all'>)
      : 'all';

  return state;
}

export function serializeStateToSearch(state: UiState): string {
  const params = new URLSearchParams();

  if (state.matrixCategory !== 'all') {
    params.set('cat', state.matrixCategory);
  }
  if (state.matrixCapability !== 'all') {
    params.set('cap', state.matrixCapability);
  }
  if (state.matrixMdOnly) {
    params.set('md', '1');
  }
  if (state.drawerProviderId) {
    params.set('drawer', state.drawerProviderId);
  }
  if (state.paletteOpen && state.paletteQuery.trim().length > 0) {
    params.set('q', state.paletteQuery.trim());
  }
  if (state.feedKind !== 'all') {
    params.set('feed', state.feedKind);
  }

  const encoded = params.toString();
  return encoded ? `?${encoded}` : '';
}

export function syncUrlFromState(state: UiState): void {
  if (typeof window === 'undefined' || !window.history?.replaceState) return;
  const nextSearch = serializeStateToSearch(state);
  if (window.location.search === nextSearch) return;
  const nextUrl = `${window.location.pathname}${nextSearch}${window.location.hash}`;
  window.history.replaceState(null, '', nextUrl);
}

export function createInitialState(searchOverride?: string): UiState {
  const isDark =
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : false;
  const state: UiState = {
    theme: isDark ? 'dark' : 'light',
    matrixCategory: 'all',
    matrixCapability: 'all',
    matrixMdOnly: false,
    velocityWindow: '7d',
    feedKind: 'all',
    feedWindow: '30d',
    feedProvider: 'all',
    sdkCategory: 'all',
    sdkFilterText: '',
    drawerProviderId: null,
    drawerQuery: '',
    drawerSection: 'all',
    paletteOpen: false,
    paletteQuery: '',
    paletteSelectedIndex: 0,
  };

  const search =
    searchOverride !== undefined
      ? searchOverride
      : typeof window !== 'undefined'
        ? window.location.search
        : '';

  return search ? applyQuerySearchToState(state, search) : state;
}
