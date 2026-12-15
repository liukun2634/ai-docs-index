import type { ProviderCategory } from './types';

export type MatrixCategoryFilter = 'all' | ProviderCategory;
export type FeedKindFilter = 'all' | 'docs' | 'sdk_release' | 'curated_highlight';
export type FeedWindowFilter = '7d' | '30d' | 'all';

export interface UiState {
  theme: 'dark' | 'light';
  matrixCategory: MatrixCategoryFilter;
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

export function createInitialState(): UiState {
  const isDark = document.documentElement.classList.contains('dark');
  return {
    theme: isDark ? 'dark' : 'light',
    matrixCategory: 'all',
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
}
