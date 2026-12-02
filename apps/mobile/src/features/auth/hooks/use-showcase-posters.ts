import { useEffect, useState } from 'react';

import { moviesApi } from '@/features/movies/api/movies-api';

// Kept for the session: welcome → login → check-email reuse it without refetching or flashing.
let cached: string[] | null = null;

/** Trending poster paths for the background of the screens before the app. */
export function useShowcasePosters() {
  const [posters, setPosters] = useState<string[]>(cached ?? []);

  useEffect(() => {
    if (cached) return;
    moviesApi
      .showcase()
      .then(({ data }) => {
        cached = data;
        setPosters(data);
      })
      .catch(() => {});
  }, []);

  return posters;
}
