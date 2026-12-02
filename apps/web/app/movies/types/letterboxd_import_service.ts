import type { MediaType } from '#movies/enums/media_type'
import type User from '#users/models/user'

/** One film of a Letterboxd export, its lists folded together. */
export interface LetterboxdFilm {
  name: string
  year: number | null
  watched: boolean
  watchlist: boolean
  /** 1–10, already converted from Letterboxd's half stars. */
  rating: number | null
  /** `YYYY-MM-DD`, the first known watch. */
  watchedOn: string | null
  /** Given by the RSS feed: no need to search TMDB by name. */
  tmdb?: { id: number; mediaType: MediaType }
}

export interface LetterboxdImportInput {
  user: User
  films: LetterboxdFilm[]
  language: string
}

export interface LetterboxdProfileImportInput {
  user: User
  username: string
  language: string
}

export interface LetterboxdImportResult {
  /** Titles added or updated as watched, rated or not. */
  watched: number
  rated: number
  watchlist: number
  /** Already in the library in a way the import must not change. */
  unchanged: number
  /** Films TMDB found nothing for: listed so the user can add them by hand. */
  notFound: string[]
  /** Films past `MAX_IMPORTED_FILMS`, watchlist first: not imported. */
  leftOut: number
}
