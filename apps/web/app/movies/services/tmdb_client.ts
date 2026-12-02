import env from '#start/env'

import TmdbException from '#movies/exceptions/tmdb_exception'

const BASE_URL = 'https://api.themoviedb.org/3'

/** TMDB answers change slowly: a few minutes of cache saves most of the rate limit. */
const CACHE_TTL_MS = 10 * 60 * 1000
const CACHE_MAX_ENTRIES = 1000

type Query = Record<string, string | number | boolean | undefined>

// Module level: services are resolved per request, the cache must outlive them.
const cache = new Map<string, { expiresAt: number; value: unknown }>()

/**
 * Thin HTTP client over the TMDB v3 API. Accepts either a v4 "API Read Access Token"
 * (sent as a Bearer header) or a v3 API key (sent as `api_key`), the two credentials
 * TMDB hands out on the same settings page.
 */
export default class TmdbClient {
  async get<T>(path: string, query: Query = {}): Promise<T> {
    const url = new URL(`${BASE_URL}${path}`)
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== '') url.searchParams.set(key, String(value))
    }

    const credential = env.get('TMDB_API_TOKEN')
    const headers: Record<string, string> = { accept: 'application/json' }
    // v4 tokens are JWTs; v3 keys are 32 hex chars.
    if (credential.includes('.')) headers.authorization = `Bearer ${credential}`
    else url.searchParams.set('api_key', credential)

    const key = url.toString()
    const cached = cache.get(key)
    if (cached && cached.expiresAt > Date.now()) return cached.value as T

    const response = await fetch(url, { headers })
    if (!response.ok) {
      throw new TmdbException(`TMDB answered ${response.status} on ${path}`, {
        status: response.status === 404 ? 404 : 502,
      })
    }

    const value = (await response.json()) as T
    this.remember(key, value)
    return value
  }

  private remember(key: string, value: unknown) {
    if (cache.size >= CACHE_MAX_ENTRIES) {
      const oldest = cache.keys().next().value
      if (oldest !== undefined) cache.delete(oldest)
    }
    cache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, value })
  }
}
