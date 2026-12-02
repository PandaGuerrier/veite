import { useEffect, useState } from 'react';

import { articlesApi, type Headline } from '@/features/articles/api/articles-api';

// Kept for the session: welcome → login → check-email reuse it without refetching or flashing.
let cached: Headline[] | null = null;

/** The latest headlines for the background of the screens before the app. */
export function useShowcaseHeadlines() {
  const [headlines, setHeadlines] = useState<Headline[]>(cached ?? []);

  useEffect(() => {
    if (cached) return;
    articlesApi
      .showcase()
      .then(({ data }) => {
        cached = data;
        setHeadlines(data);
      })
      .catch(() => {});
  }, []);

  return headlines;
}
