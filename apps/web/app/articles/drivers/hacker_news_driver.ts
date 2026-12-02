import { DateTime } from 'luxon'

import type Source from '#articles/models/source'
import type FeedClient from '#articles/services/feed_client'
import { httpUrl, plainText } from '#articles/services/text'
import type { FeedDriver, IngestedArticle } from '#articles/types/ingestion_service'

interface AlgoliaResponse {
  hits: {
    objectID: string
    title: string | null
    url: string | null
    author: string
    points: number | null
    story_text?: string | null
    created_at: string
  }[]
}

/** Hacker News through its Algolia search API: one call for a whole listing, points included. */
export default class HackerNewsDriver implements FeedDriver {
  async fetch(source: Source, client: FeedClient): Promise<IngestedArticle[]> {
    const url = new URL(source.url)
    url.searchParams.set('hitsPerPage', '50')

    const { hits } = await client.json<AlgoliaResponse>(url.toString())
    return hits.flatMap((hit) => {
      if (!hit.title) return []
      return {
        externalId: hit.objectID,
        // Ask HN and text posts have no link of their own.
        url: httpUrl(hit.url) ?? `https://news.ycombinator.com/item?id=${hit.objectID}`,
        title: hit.title,
        summary: plainText(hit.story_text ?? ''),
        author: hit.author,
        popularity: hit.points ?? 0,
        publishedAt: DateTime.fromISO(hit.created_at),
      }
    })
  }
}
