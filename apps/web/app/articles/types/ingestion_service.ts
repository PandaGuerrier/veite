import type { DateTime } from 'luxon'

import type { ArticleCategory } from '#articles/enums/article_category'
import type { Severity } from '#articles/enums/severity'
import type { SourceDriver } from '#articles/enums/source_driver'
import type FeedClient from '#articles/services/feed_client'
import type Source from '#articles/models/source'

/** An article as a driver read it, before it is tagged and stored. */
export interface IngestedArticle {
  externalId: string
  url: string
  title: string
  summary: string
  imageUrl?: string | null
  author?: string | null
  popularity?: number
  severity?: Severity | null
  /** Topics the source itself gives (dev.to tags, an advisory's ecosystem…). */
  topics?: string[]
  publishedAt: DateTime
}

export interface FeedDriver {
  fetch(source: Source, client: FeedClient): Promise<IngestedArticle[]>
}

export type FeedDrivers = Record<SourceDriver, FeedDriver>

export interface CatalogSource {
  key: string
  name: string
  driver: SourceDriver
  url: string
  category: ArticleCategory
  topics?: string[]
}

export interface IngestionReport {
  sources: number
  failed: { key: string; error: string }[]
  /** Articles seen for the first time. */
  created: number
}
