import type { MediaType } from '#movies/enums/media_type'

/** A movie or a series as the app shows it, whatever TMDB endpoint it came from. */
export type TitleSummary = {
  tmdbId: number
  mediaType: MediaType
  title: string
  originalTitle: string | null
  overview: string
  posterPath: string | null
  backdropPath: string | null
  releaseYear: number | null
  genreIds: number[]
  voteAverage: number
  voteCount: number
  popularity: number
}

export type TitleDetails = TitleSummary & {
  genres: { id: number; name: string }[]
  runtime: number | null
  seasons: number | null
  tagline: string | null
  cast: { name: string; character: string | null; profilePath: string | null }[]
  directors: string[]
  /** The saga a movie belongs to (TMDB "collection"); always null for series. */
  collection: { id: number; name: string } | null
  /** A YouTube video key, picked by `pickTrailer`. */
  trailer: Trailer | null
}

export type Trailer = { key: string; name: string }

export interface Collection {
  id: number
  name: string
  parts: TitleSummary[]
}

export interface SearchInput {
  query: string
  mediaType?: MediaType
  page?: number
  language: string
  /** Release year; only applies with a `mediaType`. */
  year?: number
}

export interface DiscoverInput {
  mediaType: MediaType
  genres: number[]
  withoutGenres?: number[]
  /** Every genre required instead of any of them. */
  allGenres?: boolean
  /** Inclusive release bounds, `YYYY-MM-DD`. */
  releaseFrom?: string
  releaseTo?: string
  originalLanguage?: string
  /** Streaming only on one of these TMDB providers, in `region`. */
  providers?: number[]
  region?: string
  minVotes?: number
  /** Lesser-known titles only (few votes but well rated), best rated first. */
  niche?: boolean
  page?: number
  language: string
}

export interface Paginated<T> {
  page: number
  totalPages: number
  results: T[]
}
