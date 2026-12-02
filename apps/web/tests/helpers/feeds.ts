import app from '@adonisjs/core/services/app'

import FeedClient from '#articles/services/feed_client'

/**
 * Swaps the feed client for canned answers, keyed by a fragment of the URL asked.
 * Returns the cleanup, so it can be used as `group.each.setup(() => fakeFeeds({...}))`.
 */
export function fakeFeeds(answers: Record<string, unknown>) {
  const answer = (url: string) => {
    const key = Object.keys(answers).find((fragment) => url.includes(fragment))
    if (!key) throw new Error(`No canned feed for ${url}`)
    return answers[key]
  }

  class FakeFeedClient extends FeedClient {
    async text(url: string) {
      return String(answer(url))
    }

    async json<T>(url: string) {
      return answer(url) as T
    }

    async page(url: string) {
      return String(answer(url))
    }
  }

  app.container.swap(FeedClient, () => new FakeFeedClient())
  return () => app.container.restore(FeedClient)
}
