import { useCallback, useRef, useState } from 'react';

import { useAuth } from '@/features/auth/providers/auth-provider';
import { errorMessage } from '@/lib/error-message';

import { moviesApi, type DeckCard, type MediaType, type SwipeDirection } from '../api/movies-api';

/** Below this many cards left, the next batch is fetched in the background. */
const REFILL_AT = 3;

const keyOf = (card: DeckCard) => `${card.mediaType}:${card.tmdbId}`;

export function useDeck(moods: string[], mediaType: MediaType, niche = false) {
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
        const { data } = await moviesApi.deck(token, { moods, mediaType, niche, skip: current.map(keyOf) });
        setAiRanked(data.aiRanked);
        setExhausted(data.cards.length === 0);
        setCards((previous) => {
          const known = new Set(previous.map(keyOf));
          return [...previous, ...data.cards.filter((card) => !known.has(keyOf(card)))];
        });
      } catch (e) {
        setError(errorMessage(e));
      } finally {
        fetching.current = false;
        setLoading(false);
      }
    },
    [token, moods, mediaType, niche]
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
      moviesApi
        .swipe(token, { tmdbId: top.tmdbId, mediaType: top.mediaType, direction, moods })
        .catch((e) => console.warn('Swipe not saved', e));
      if (rest.length <= REFILL_AT && !exhausted) void loadMore(rest);
    },
    [cards, token, moods, exhausted, loadMore]
  );

  const reset = useCallback(async () => {
    if (!token) return;
    await moviesApi.resetSwipes(token);
    start();
  }, [token, start]);

  return { cards, aiRanked, loading, error, start, answer, reset, keyOf };
}
