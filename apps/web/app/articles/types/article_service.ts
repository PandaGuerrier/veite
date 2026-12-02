import type { ArticleCategory } from '#articles/enums/article_category'
import type { Severity } from '#articles/enums/severity'
import type { SwipeDirection } from '#articles/enums/swipe_direction'
import type { Topic } from '#articles/enums/topic'
import type User from '#users/models/user'

/** An article as the clients show it, on a card, a search row or the user's list. */
export interface ArticleSummary {
  id: string
  url: string
  title: string
  summary: string
  imageUrl: string | null
  author: string | null
  category: ArticleCategory
  topics: string[]
  popularity: number
  severity: Severity | null
  publishedAt: string
  source: { key: string; name: string } | null
  /** The user's answer in the deck, when the query loaded it; null: not answered. */
  swipe: SwipeDirection | null
}

export interface Headline {
  title: string
  source: string
  category: ArticleCategory
}

export interface SearchArticlesInput {
  user: User
  query?: string
  category?: ArticleCategory
  topic?: Topic
  page?: number
  perPage?: number
}

export interface ListLikedInput {
  user: User
  category?: ArticleCategory
  page?: number
  perPage?: number
}
