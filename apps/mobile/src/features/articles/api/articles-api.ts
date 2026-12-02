import { request } from '@/lib/api';
import { RequestTypes } from '@/lib/types/request-types';

export type ArticleCategory = 'security' | 'release' | 'launch' | 'news' | 'discussion';
export type Severity = 'low' | 'medium' | 'high' | 'critical';
export type SwipeDirection = 'right' | 'left';

export type Article = {
  id: string;
  url: string;
  title: string;
  summary: string;
  imageUrl: string | null;
  author: string | null;
  category: ArticleCategory;
  topics: string[];
  popularity: number;
  severity: Severity | null;
  publishedAt: string;
  source: { key: string; name: string } | null;
  /** The user's answer in the deck; null: not answered yet. */
  swipe: SwipeDirection | null;
};

export type DeckCard = Article & {
  /** One line from the AI on why it matters; null while the AI is off. */
  pitch: string | null;
  /** 0–100, how well it matches what the user swiped right before. */
  match: number;
};

export type Headline = { title: string; source: string; category: ArticleCategory };

type Page<T> = { data: T[]; metadata: { currentPage: number; lastPage: number; total: number } };

function qs(params: Record<string, string | number | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : '';
}

export const articlesApi = {
  /** Public: the latest headlines behind the screens before the app. */
  showcase: () => request<{ data: Headline[] }>('/showcase'),

  deck: (token: string, params: { category?: ArticleCategory; skip?: string[] }) =>
    request<{ data: { cards: DeckCard[]; aiRanked: boolean } }>(
      `/deck${qs({ category: params.category, skip: params.skip?.join(',') })}`,
      { token },
    ),

  swipe: (token: string, body: { articleId: string; direction: SwipeDirection }) =>
    request<void>('/swipes', { method: RequestTypes.POST, body, token }),

  /** Forgets the passes: they are dealt again, the liked articles stay in the list. */
  resetSwipes: (token: string) => request<void>('/swipes', { method: RequestTypes.DELETE, token }),

  search: (token: string, params: { q?: string; category?: ArticleCategory; page?: number }) =>
    request<Page<Article>>(`/search${qs(params)}`, { token }),

  library: (token: string, params: { category?: ArticleCategory; page?: number } = {}) =>
    request<Page<Article>>(`/library${qs(params)}`, { token }),

  removeFromLibrary: (token: string, articleId: string) =>
    request<void>(`/library/${articleId}`, { method: RequestTypes.DELETE, token }),
};
