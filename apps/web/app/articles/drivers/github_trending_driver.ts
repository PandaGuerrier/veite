import { DateTime } from 'luxon'

import type Source from '#articles/models/source'
import type FeedClient from '#articles/services/feed_client'
import { githubHeaders } from '#articles/services/github'
import type { FeedDriver, IngestedArticle } from '#articles/types/ingestion_service'

/** A repository this young with this many stars is a launch people noticed. */
const MAX_AGE_DAYS = 21
const MIN_STARS = 300

interface SearchResponse {
  items: {
    id: number
    full_name: string
    html_url: string
    description: string | null
    stargazers_count: number
    language: string | null
    topics?: string[]
    created_at: string
    owner: { login: string; avatar_url: string }
  }[]
}

/** GitHub has no trending API: new repositories that already gathered stars stand in for it. */
export default class GithubTrendingDriver implements FeedDriver {
  async fetch(source: Source, client: FeedClient): Promise<IngestedArticle[]> {
    const since = DateTime.utc().minus({ days: MAX_AGE_DAYS }).toISODate()
    const url = new URL(source.url)
    url.searchParams.set('q', `created:>${since} stars:>${MIN_STARS}`)
    url.searchParams.set('sort', 'stars')
    url.searchParams.set('order', 'desc')
    url.searchParams.set('per_page', '50')

    const { items } = await client.json<SearchResponse>(url.toString(), githubHeaders())
    return items.map((repository) => ({
      externalId: String(repository.id),
      url: repository.html_url,
      title: repository.full_name,
      summary: repository.description ?? '',
      imageUrl: repository.owner.avatar_url,
      author: repository.owner.login,
      popularity: repository.stargazers_count,
      topics: [repository.language?.toLowerCase(), ...(repository.topics ?? [])].flatMap(
        (topic) => topic ?? []
      ),
      publishedAt: DateTime.fromISO(repository.created_at),
    }))
  }
}
