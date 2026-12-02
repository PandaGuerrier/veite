import type { ArticleCategory } from '#articles/enums/article_category'
import type { ArticleSummary } from '#articles/types/article_service'
import type User from '#users/models/user'

export interface DeckInput {
  user: User
  /** Only cards of this category; all of them otherwise. */
  category?: ArticleCategory
  /** Cards to deal; the client asks for more when it runs low. */
  limit?: number
  /** Articles on screen but not answered yet, so the next batch doesn't repeat them. */
  skip?: string[]
}

export interface DeckCard extends ArticleSummary {
  /** One line on why it is worth reading, from the AI; null while the AI is off. */
  pitch: string | null
  /** 0–100, how well it matches what the user swiped right before. */
  match: number
}

export interface Deck {
  cards: DeckCard[]
  /** Whether the AI ranked and pitched the cards, or the plain scoring did. */
  aiRanked: boolean
}

/** What the swipes say of a user's interests, each centred on 0 (-1 passed … +1 loved). */
export interface InterestProfile {
  topics: Map<string, number>
  sources: Map<string, number>
  categories: Map<string, number>
  /** Swipes the profile was built from: 0 is a new user. */
  swipes: number
}

/** The fields of an article the scoring reads. */
export interface Scorable {
  sourceUuid: string
  category: string
  topics: string[]
  popularity: number
  severity: string | null
  /** Hours since it was published. */
  ageHours: number
}
