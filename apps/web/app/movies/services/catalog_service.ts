import { inject } from '@adonisjs/core'

import type { MediaType } from '#movies/enums/media_type'
import TmdbClient from '#movies/services/tmdb_client'
import type {
  Collection,
  DiscoverInput,
  Paginated,
  SearchInput,
  TitleDetails,
  TitleSummary,
  Trailer,
} from '#movies/types/catalog_service'

/** The fields TMDB lists share across /search, /discover, /trending, /recommendations. */
interface TmdbListItem {
  id: number
  media_type?: string
  title?: string
  name?: string
  original_title?: string
  original_name?: string
  overview?: string
  poster_path?: string | null
  backdrop_path?: string | null
  release_date?: string
  first_air_date?: string
  genre_ids?: number[]
  genres?: { id: number; name: string }[]
  vote_average?: number
  vote_count?: number
  popularity?: number
}

interface TmdbPage {
  page: number
  total_pages: number
  results: TmdbListItem[]
}

interface TmdbVideo {
  key: string
  name: string
  site: string
  type: string
  official?: boolean
  iso_639_1?: string | null
  published_at?: string
}

/**
 * The video to show as "the trailer": YouTube only, a trailer before a teaser, official first,
 * the user's language before English, then the most recent.
 */
export function pickTrailer(videos: TmdbVideo[], language: string): Trailer | null {
  const lang = language.slice(0, 2)
  const rank = (video: TmdbVideo) => [
    video.type === 'Trailer' ? 0 : 1,
    video.official ? 0 : 1,
    video.iso_639_1 === lang ? 0 : video.iso_639_1 === 'en' ? 1 : 2,
    -Date.parse(video.published_at ?? '') || 0,
  ]
  const best = videos
    .filter((video) => video.site === 'YouTube' && ['Trailer', 'Teaser'].includes(video.type))
    .map((video) => ({ video, rank: rank(video) }))
    .sort((a, b) => {
      for (let i = 0; i < a.rank.length; i++)
        if (a.rank[i] !== b.rank[i]) return a.rank[i] - b.rank[i]
      return 0
    })[0]?.video
  return best ? { key: best.key, name: best.name } : null
}

interface TmdbDetails extends TmdbListItem {
  runtime?: number | null
  episode_run_time?: number[]
  number_of_seasons?: number
  tagline?: string | null
  credits?: {
    cast?: { name: string; character?: string; profile_path?: string | null }[]
    crew?: { name: string; job?: string }[]
  }
  videos?: { results?: TmdbVideo[] }
  created_by?: { name: string }[]
  belongs_to_collection?: { id: number; name: string } | null
}

interface TmdbCollection {
  id: number
  name: string
  parts: TmdbListItem[]
}

/**
 * "Niche" titles: enough votes for the rating to mean something, few enough to stay off
 * the beaten track (blockbusters have thousands). Series get far fewer votes than films.
 */
export const NICHE_VOTES: Record<MediaType, { min: number; max: number }> = {
  movie: { min: 50, max: 1000 },
  tv: { min: 20, max: 300 },
}
/** Niche doesn't mean bad: only the well rated ones. */
const NICHE_MIN_RATING = 6.5

const LANGUAGES: Record<string, string> = { fr: 'fr-FR', en: 'en-US', pt: 'pt-BR' }

/** The app locale ("fr") as TMDB's language parameter ("fr-FR"). */
export function tmdbLanguage(locale: string | undefined): string {
  return LANGUAGES[locale?.slice(0, 2) ?? ''] ?? 'fr-FR'
}

/** The country of a TMDB language (`fr-FR` → `FR`): where streaming availability is read. */
export function tmdbRegion(language: string): string {
  return language.split('-')[1] ?? 'FR'
}

function yearOf(date: string | undefined): number | null {
  const year = Number.parseInt(date?.slice(0, 4) ?? '', 10)
  return Number.isFinite(year) ? year : null
}

function toSummary(item: TmdbListItem, mediaType: MediaType): TitleSummary {
  return {
    tmdbId: item.id,
    mediaType,
    title: item.title ?? item.name ?? '',
    originalTitle: item.original_title ?? item.original_name ?? null,
    overview: item.overview ?? '',
    posterPath: item.poster_path ?? null,
    backdropPath: item.backdrop_path ?? null,
    releaseYear: yearOf(item.release_date ?? item.first_air_date),
    genreIds: item.genre_ids ?? item.genres?.map((genre) => genre.id) ?? [],
    voteAverage: item.vote_average ?? 0,
    voteCount: item.vote_count ?? 0,
    popularity: item.popularity ?? 0,
  }
}

function toPage(page: TmdbPage, mediaType: MediaType): Paginated<TitleSummary> {
  return {
    page: page.page,
    totalPages: page.total_pages,
    results: page.results.map((item) => toSummary(item, mediaType)),
  }
}

@inject()
export default class CatalogService {
  constructor(protected tmdb: TmdbClient) {}

  /** Movies and series together unless `mediaType` narrows it; people are left out. */
  async search({ query, mediaType, page = 1, language, year }: SearchInput) {
    if (mediaType) {
      const result = await this.tmdb.get<TmdbPage>(`/search/${mediaType}`, {
        query,
        page,
        language,
        include_adult: false,
        [mediaType === 'movie' ? 'primary_release_year' : 'first_air_date_year']: year,
      })
      return toPage(result, mediaType)
    }

    const result = await this.tmdb.get<TmdbPage>('/search/multi', {
      query,
      page,
      language,
      include_adult: false,
    })
    return {
      page: result.page,
      totalPages: result.total_pages,
      results: result.results
        .filter((item) => item.media_type === 'movie' || item.media_type === 'tv')
        .map((item) => toSummary(item, item.media_type as MediaType)),
    }
  }

  async discover({
    mediaType,
    genres,
    withoutGenres = [],
    allGenres = false,
    releaseFrom,
    releaseTo,
    originalLanguage,
    providers = [],
    region,
    minVotes,
    niche = false,
    page = 1,
    language,
  }: DiscoverInput) {
    const dateField = mediaType === 'movie' ? 'primary_release_date' : 'first_air_date'
    const nicheRange = NICHE_VOTES[mediaType]
    const result = await this.tmdb.get<TmdbPage>(`/discover/${mediaType}`, {
      language,
      page,
      'include_adult': false,
      'sort_by': niche ? 'vote_average.desc' : 'popularity.desc',
      // `|` is OR in TMDB filters (any of the mood's genres will do), `,` is AND.
      'with_genres': genres.join(allGenres ? ',' : '|'),
      'without_genres': withoutGenres.join(','),
      'vote_count.gte': minVotes ?? (niche ? nicheRange.min : mediaType === 'movie' ? 200 : 100),
      ...(niche && {
        'vote_count.lte': nicheRange.max,
        'vote_average.gte': NICHE_MIN_RATING,
      }),
      ...(releaseFrom && { [`${dateField}.gte`]: releaseFrom }),
      ...(releaseTo && { [`${dateField}.lte`]: releaseTo }),
      ...(originalLanguage && { with_original_language: originalLanguage }),
      ...(providers.length && {
        with_watch_providers: providers.join('|'),
        watch_region: region,
        with_watch_monetization_types: 'flatrate',
      }),
    })
    return toPage(result, mediaType)
  }

  /** The subscription platforms streaming a title in `region`: TMDB id and logo. */
  async watchProviders(mediaType: MediaType, tmdbId: number, region: string) {
    const result = await this.tmdb.get<{
      results?: Record<
        string,
        { flatrate?: { provider_id: number; logo_path?: string | null }[] } | undefined
      >
    }>(`/${mediaType}/${tmdbId}/watch/providers`)
    const flatrate = result.results?.[region]?.flatrate
    return Array.isArray(flatrate)
      ? flatrate.map((provider) => ({
          id: provider.provider_id,
          logoPath: provider.logo_path ?? null,
        }))
      : []
  }

  /** Logo path of every subscription platform TMDB knows in `region`, by provider id. */
  async providerLogos(region: string) {
    const result = await this.tmdb.get<{
      results?: { provider_id: number; logo_path: string | null }[]
    }>('/watch/providers/movie', { watch_region: region })
    const logos = new Map<number, string>()
    for (const provider of Array.isArray(result.results) ? result.results : []) {
      if (provider.logo_path) logos.set(provider.provider_id, provider.logo_path)
    }
    return logos
  }

  async trending(mediaType: MediaType, language: string) {
    return toPage(
      await this.tmdb.get<TmdbPage>(`/trending/${mediaType}/week`, { language }),
      mediaType
    )
  }

  /** TMDB's "people who liked this also liked" list for one title. */
  async recommendations(mediaType: MediaType, tmdbId: number, language: string) {
    const result = await this.tmdb.get<TmdbPage>(`/${mediaType}/${tmdbId}/recommendations`, {
      language,
    })
    return toPage(result, mediaType).results
  }

  /** TMDB's "similar" list (same keywords and genres), a wider net than recommendations. */
  async similar(mediaType: MediaType, tmdbId: number, language: string) {
    const result = await this.tmdb.get<TmdbPage>(`/${mediaType}/${tmdbId}/similar`, { language })
    return toPage(result, mediaType).results
  }

  /** A movie saga, its films in release order (unknown dates last). */
  async collection(collectionId: number, language: string): Promise<Collection> {
    const result = await this.tmdb.get<TmdbCollection>(`/collection/${collectionId}`, { language })
    const parts = result.parts
      .map((item) => toSummary(item, 'movie'))
      .sort((a, b) => (a.releaseYear ?? 9999) - (b.releaseYear ?? 9999))
    return { id: result.id, name: result.name, parts }
  }

  async details(mediaType: MediaType, tmdbId: number, language: string): Promise<TitleDetails> {
    const item = await this.tmdb.get<TmdbDetails>(`/${mediaType}/${tmdbId}`, {
      language,
      append_to_response: 'credits,videos',
      include_video_language: `${language.slice(0, 2)},en,null`,
    })

    const directors =
      mediaType === 'movie'
        ? (item.credits?.crew ?? []).filter((m) => m.job === 'Director').map((m) => m.name)
        : (item.created_by ?? []).map((creator) => creator.name)

    return {
      ...toSummary(item, mediaType),
      genres: item.genres ?? [],
      runtime: item.runtime ?? item.episode_run_time?.[0] ?? null,
      seasons: item.number_of_seasons ?? null,
      tagline: item.tagline || null,
      cast: (item.credits?.cast ?? []).slice(0, 10).map((member) => ({
        name: member.name,
        character: member.character ?? null,
        profilePath: member.profile_path ?? null,
      })),
      directors,
      collection: item.belongs_to_collection
        ? { id: item.belongs_to_collection.id, name: item.belongs_to_collection.name }
        : null,
      trailer: pickTrailer(item.videos?.results ?? [], language),
    }
  }

  async genres(mediaType: MediaType, language: string) {
    const result = await this.tmdb.get<{ genres: { id: number; name: string }[] }>(
      `/genre/${mediaType}/list`,
      { language }
    )
    return result.genres
  }
}
