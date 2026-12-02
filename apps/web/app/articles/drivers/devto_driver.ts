import { DateTime } from 'luxon'

import type Source from '#articles/models/source'
import type FeedClient from '#articles/services/feed_client'
import type { FeedDriver, IngestedArticle } from '#articles/types/ingestion_service'

interface DevtoArticle {
  id: number
  title: string
  description: string
  url: string
  cover_image: string | null
  social_image: string | null
  tag_list: string[]
  positive_reactions_count: number
  published_at: string
  user: { name: string }
}

export default class DevtoDriver implements FeedDriver {
  async fetch(source: Source, client: FeedClient): Promise<IngestedArticle[]> {
    const articles = await client.json<DevtoArticle[]>(source.url)
    return articles.map((article) => ({
      externalId: String(article.id),
      url: article.url,
      title: article.title,
      summary: article.description ?? '',
      imageUrl: article.cover_image ?? article.social_image,
      author: article.user.name,
      popularity: article.positive_reactions_count,
      topics: article.tag_list,
      publishedAt: DateTime.fromISO(article.published_at),
    }))
  }
}
