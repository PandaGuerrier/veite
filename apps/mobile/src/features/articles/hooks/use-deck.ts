import { useCallback, useRef, useState } from 'react';

import { useAuth } from '@/features/auth/providers/auth-provider';
import { errorMessage } from '@/lib/error-message';

import { articlesApi, type ArticleCategory, type DeckCard, type SwipeDirection } from '../api/articles-api';

/** Below this many cards left, the next batch is fetched in the background. */
const REFILL_AT = 3;

export function useDeck(category?: ArticleCategory) {
  const { token } = useAuth();
  const [cards, setCards] = useState<DeckCard[]>([]);
  const [aiRanked, setAiRanked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [exhausted, setExhausted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fetching = useRef(false);

  const loadMore = useCallback(
    async (current: DeckCard[]) => {
      if (!token || fetching.current) return;
      fetching.current = true;
      setLoading(true);
      setError(null);
      try {
        const { data } = await articlesApi.deck(token, { category, skip: current.map((card) => card.id) });
        setAiRanked(data.aiRanked);
        setExhausted(data.cards.length === 0);
        setCards((previous) => {
          const known = new Set(previous.map((card) => card.id));
          return [...previous, ...data.cards.filter((card) => !known.has(card.id))];
        });
      } catch (e) {
        setError(errorMessage(e));
      } finally {
        fetching.current = false;
        setLoading(false);
      }
    },
    [token, category],
  );

  const start = useCallback(() => {
    setCards([]);
    setExhausted(false);
    void loadMore([]);
  }, [loadMore]);

  const answer = useCallback(
    (direction: SwipeDirection) => {
      const [top, ...rest] = cards;
      if (!top || !token) return;
      setCards(rest);
      articlesApi
        .swipe(token, { articleId: top.id, direction })
        .catch((e) => console.warn('Swipe not saved', e));
      if (rest.length <= REFILL_AT && !exhausted) void loadMore(rest);
    },
    [cards, token, exhausted, loadMore],
  );

  const reset = useCallback(async () => {
    if (!token) return;
    await articlesApi.resetSwipes(token);
    start();
  }, [token, start]);

  return { cards, aiRanked, loading, error, start, answer, reset };
}
