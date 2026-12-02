import app from '@adonisjs/core/services/app'

import TmdbClient from '#movies/services/tmdb_client'

type Item = {
  id: number
  title?: string
  name?: string
  genre_ids?: number[]
  release_date?: string
  belongs_to_collection?: { id: number; name: string }
  /** TMDB provider ids streaming it in FR. */
  providers?: number[]
  videos?: {
    key: string
    name: string
    site: string
    type: string
    official?: boolean
    iso_639_1?: string | null
    published_at?: string
  }[]
}

/**
 * Swaps the TMDB client for canned answers: `/discover` and `/search` list `items`,
 * `/{type}/{id}` answers that item's details, `/collection/{id}` the items of that saga,
 * `/{type}/{id}/watch/providers` its `providers` in FR.
 * Returns the restore function.
 */
export function fakeTmdb(items: Item[]) {
  class FakeTmdbClient extends TmdbClient {
    async get<T>(path: string): Promise<T> {
      const detail = /^\/(movie|tv)\/(\d+)$/.exec(path)
      if (detail) {
        const item = items.find((candidate) => candidate.id === Number(detail[2]))
        return {
          ...item,
          poster_path: `/poster-${detail[2]}.jpg`,
          genres: (item?.genre_ids ?? []).map((id) => ({ id, name: `g${id}` })),
          credits: { cast: [], crew: [] },
          videos: { results: item?.videos ?? [] },
        } as T
      }
      const streaming = /^\/(movie|tv)\/(\d+)\/watch\/providers$/.exec(path)
      if (streaming) {
        const item = items.find((candidate) => candidate.id === Number(streaming[2]))
        const flatrate = (item?.providers ?? []).map((id) => ({ provider_id: id }))
        return { results: { FR: { flatrate } } } as T
      }
      const collection = /^\/collection\/(\d+)$/.exec(path)
      if (collection) {
        const parts = items.filter(
          (item) => item.belongs_to_collection?.id === Number(collection[1])
        )
        return {
          id: Number(collection[1]),
          name: parts[0]?.belongs_to_collection?.name,
          parts,
        } as T
      }
      if (path.endsWith('/recommendations')) return { page: 1, total_pages: 1, results: [] } as T
      return {
        page: 1,
        total_pages: 1,
        results: items.map((item) => ({
          vote_average: 7,
          vote_count: 2000,
          poster_path: `/poster-${item.id}.jpg`,
          media_type: 'movie',
          ...item,
        })),
      } as T
    }
  }

  app.container.swap(TmdbClient, () => new FakeTmdbClient())
  return () => app.container.restore(TmdbClient)
}
