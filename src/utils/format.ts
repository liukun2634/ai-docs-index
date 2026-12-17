import type { ProviderCategory } from '../types';

export function esc(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatRelativeDate(iso: string, nowMs = Date.now()): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return iso.slice(0, 10);
  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) return `${diffMonths}mo ago`;
  return iso.slice(0, 10);
}

export function formatShortDate(iso: string): string {
  if (!iso) return '';
  return iso.slice(0, 10);
}

export function formatNumber(n: number): string {
  return n.toLocaleString('en-US');
}

export function extIcon(extraClasses = 'ml-0.5 -mt-0.5'): string {
  return `<svg class="inline-block w-3 h-3 ${extraClasses} opacity-70 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M7 17L17 7M9 7h8v8"/></svg>`;
}

export function categoryBadgeMeta(category: ProviderCategory): { label: string; classes: string } {
  switch (category) {
    case 'model_lab':
      return {
        label: 'Model Lab',
        classes:
          'bg-sky-50 text-sky-700 border-sky-200/90 dark:bg-sky-500/10 dark:text-sky-300 dark:border-sky-400/25',
      };
    case 'agent_harness':
      return {
        label: 'Agent Harness',
        classes:
          'bg-indigo-50 text-indigo-700 border-indigo-200/90 dark:bg-violet-500/10 dark:text-violet-300 dark:border-violet-400/25',
      };
    case 'protocol':
      return {
        label: 'Protocol',
        classes:
          'bg-teal-50 text-teal-700 border-teal-200/90 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-400/25',
      };
    case 'framework':
      return {
        label: 'SDK / Framework',
        classes:
          'bg-amber-50 text-amber-800 border-amber-200/90 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-400/25',
      };
  }
}
