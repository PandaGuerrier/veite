import type { MediaType } from '#movies/enums/media_type'
import type { Mood } from '#movies/enums/mood'
import type { Provider } from '#movies/enums/provider'
import type { TitleSummary } from '#movies/types/catalog_service'
import type User from '#users/models/user'

export interface DeckInput {
  user: User
  moods: Mood[]
  mediaType: MediaType
  language: string
  /** Cards to deal; the client asks for more when it runs low. */
  limit?: number
  /** Titles on screen but not answered yet, so the next batch doesn't repeat them. */
  skip?: string[]
  /** Lesser-known titles only: hidden gems rather than blockbusters. */
  niche?: boolean
}

export interface DeckCard extends TitleSummary {
  /** One line on why this title fits the mood, from the AI; null without AI. */
  pitch: string | null
  /** 0–100, how well it matches mood + taste. */
  match: number
  /** Streaming platforms it is on, among the user's (or all known ones if they declared none). */
  providers: { key: Provider; name: string; logoPath: string | null }[]
}

export interface Deck {
  cards: DeckCard[]
  /** Whether the AI ranked and pitched the cards, or the plain scoring did. */
  aiRanked: boolean
}

export interface GroupDeckInput {
  /** Everyone in the group: their tastes are blended and what any of them watched is left out. */
  users: User[]
  moods: Mood[]
  mediaType: MediaType
  language: string
  limit?: number
  /** Lesser-known titles only: hidden gems rather than blockbusters. */
  niche?: boolean
}
