type Size = 'w92' | 'w185' | 'w342' | 'w500' | 'w780';

export function tmdbImage(path: string | null | undefined, size: Size = 'w342') {
  return path ? `https://image.tmdb.org/t/p/${size}${path}` : null;
}
