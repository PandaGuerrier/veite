import type { ArticleCategory, Severity } from '../api/articles-api';

export const CATEGORY_LABELS: Record<ArticleCategory, string> = {
  security: 'Sécurité',
  release: 'Mises à jour',
  launch: 'Nouveautés',
  news: 'Articles',
  discussion: 'Discussions',
};

/** The category filter of the deck, the search and the list: `all` first. */
export const CATEGORY_FILTERS: { label: string; value: 'all' | ArticleCategory }[] = [
  { label: 'Tout', value: 'all' },
  ...(Object.keys(CATEGORY_LABELS) as ArticleCategory[]).map((value) => ({
    label: CATEGORY_LABELS[value],
    value,
  })),
];

export const SEVERITY_LABELS: Record<Severity, string> = {
  low: 'Faible',
  medium: 'Moyenne',
  high: 'Élevée',
  critical: 'Critique',
};

export const SEVERITY_COLORS: Record<Severity, string> = {
  low: '#30A46C',
  medium: '#F5A524',
  high: '#F76B15',
  critical: '#E5484D',
};

const MINUTE = 60_000;

/** "il y a 3 h": a daily watch reads in hours, then in days. */
export function timeAgo(iso: string, now = Date.now()) {
  const elapsed = Math.max(now - new Date(iso).getTime(), 0);
  if (elapsed < 60 * MINUTE) return `il y a ${Math.max(Math.round(elapsed / MINUTE), 1)} min`;
  if (elapsed < 24 * 60 * MINUTE) return `il y a ${Math.round(elapsed / (60 * MINUTE))} h`;
  return `il y a ${Math.round(elapsed / (24 * 60 * MINUTE))} j`;
}
