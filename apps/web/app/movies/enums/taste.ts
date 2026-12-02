import type { MediaType } from '#movies/enums/media_type'

/**
 * Kinds of cinema picked at onboarding. Like moods, TMDB genre ids per media type;
 * `allGenres` asks for every genre at once (a romcom is comedy AND romance) and
 * `originalLanguage` targets a cinema rather than a genre.
 */
interface TasteDefinition {
  emoji: string
  genres: Record<MediaType, number[]>
  allGenres?: boolean
  originalLanguage?: string
}

export const TASTES = {
  romcom: { emoji: '💞', genres: { movie: [35, 10749], tv: [35] }, allGenres: true },
  comedy: { emoji: '😂', genres: { movie: [35], tv: [35] } },
  french: { emoji: '🥖', genres: { movie: [], tv: [] }, originalLanguage: 'fr' },
  action: { emoji: '💥', genres: { movie: [28, 12], tv: [10759] } },
  thriller: { emoji: '🔪', genres: { movie: [53, 9648], tv: [9648, 80] } },
  horror: { emoji: '👻', genres: { movie: [27], tv: [9648] } },
  scifi: { emoji: '🚀', genres: { movie: [878], tv: [10765] } },
  fantasy: { emoji: '🐉', genres: { movie: [14], tv: [10765] } },
  animation: { emoji: '🎨', genres: { movie: [16], tv: [16] } },
  anime: { emoji: '🍜', genres: { movie: [16], tv: [16] }, originalLanguage: 'ja' },
  korean: { emoji: '🇰🇷', genres: { movie: [], tv: [] }, originalLanguage: 'ko' },
  drama: { emoji: '🎭', genres: { movie: [18], tv: [18] } },
  romance: { emoji: '💘', genres: { movie: [10749], tv: [18] } },
  crime: { emoji: '🕵️', genres: { movie: [80], tv: [80] } },
  history: { emoji: '⚔️', genres: { movie: [36, 10752], tv: [10768] } },
  documentary: { emoji: '🎥', genres: { movie: [99], tv: [99] } },
  family: { emoji: '🧸', genres: { movie: [10751], tv: [10751] } },
  musical: { emoji: '🎵', genres: { movie: [10402], tv: [] } },
  western: { emoji: '🤠', genres: { movie: [37], tv: [37] } },
} satisfies Record<string, TasteDefinition>

export type Taste = keyof typeof TASTES

export const TASTE_KEYS = Object.keys(TASTES) as Taste[]

export const MAX_TASTES = 6

export function tasteDefinition(taste: Taste): TasteDefinition {
  return TASTES[taste]
}

/** A taste exists for this media type when it has genres or targets a language. */
export function tasteAvailable(taste: Taste, mediaType: MediaType) {
  const definition = tasteDefinition(taste)
  return definition.genres[mediaType].length > 0 || !!definition.originalLanguage
}
