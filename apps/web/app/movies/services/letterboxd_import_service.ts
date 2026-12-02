import { inject } from '@adonisjs/core'
import { DateTime } from 'luxon'

import type { LibraryStatus } from '#movies/enums/library_status'
import LetterboxdExportException from '#movies/exceptions/letterboxd_export_exception'
import CatalogService from '#movies/services/catalog_service'
import { filmsFromRss } from '#movies/services/letterboxd_export'
import LibraryListService from '#movies/services/library_list_service'
import LibraryService, { titleKey } from '#movies/services/library_service'
import type { TitleSummary } from '#movies/types/catalog_service'
import type {
  LetterboxdFilm,
  LetterboxdImportInput,
  LetterboxdImportResult,
  LetterboxdProfileImportInput,
} from '#movies/types/letterboxd_import_service'

/** Above this, the request would outlast the proxies' timeouts. */
export const MAX_IMPORTED_FILMS = 3000
/** TMDB serves ~50 requests/s; stay well under it. */
const CONCURRENCY = 8

@inject()
export default class LetterboxdImportService {
  constructor(
    protected catalog: CatalogService,
    protected library: LibraryService,
    protected lists: LibraryListService
  ) {}

  /**
   * The quick import: a public profile's RSS feed only holds the latest diary entries,
   * but needs nothing more than the username.
   */
  async importProfile({ user, username, language }: LetterboxdProfileImportInput) {
    let response: Response
    try {
      response = await fetch(`https://letterboxd.com/${encodeURIComponent(username)}/rss/`, {
        headers: { 'accept': 'application/rss+xml', 'user-agent': 'Moviess/1.0' },
        signal: AbortSignal.timeout(15_000),
      })
    } catch {
      throw new LetterboxdExportException('movies.import.errors.unreachable')
    }
    if (response.status === 404)
      throw new LetterboxdExportException('movies.import.errors.no_profile')
    if (!response.ok) throw new LetterboxdExportException('movies.import.errors.unreachable')

    const films = filmsFromRss(await response.text())
    if (films.length === 0)
      throw new LetterboxdExportException('movies.import.errors.empty_profile')
    return this.import({ user, films, language })
  }

  /**
   * Finds each film on TMDB and merges it into the library. What the user already did in
   * Moviess wins: an existing rating is kept, and nothing is moved back to the watchlist.
   */
  async import({ user, films, language }: LetterboxdImportInput): Promise<LetterboxdImportResult> {
    const result: LetterboxdImportResult = {
      watched: 0,
      rated: 0,
      watchlist: 0,
      unchanged: 0,
      notFound: [],
      leftOut: Math.max(0, films.length - MAX_IMPORTED_FILMS),
    }

    // A huge export loses its watchlist first: ratings say the most about a taste.
    const kept = [...films].sort((a, b) => weight(b) - weight(a)).slice(0, MAX_IMPORTED_FILMS)
    const matches = await mapWithConcurrency(kept, CONCURRENCY, async (film) => ({
      film,
      title: await this.match(film, language),
    }))
    const existing = await this.library.entriesByKey(user)
    const done = new Set<string>()
    // Every title the import touched, by its final tab: they all land in "Importé".
    const imported: Record<LibraryStatus, string[]> = { watched: [], watchlist: [] }

    for (const { film, title } of matches) {
      if (!title) {
        result.notFound.push(film.year ? `${film.name} (${film.year})` : film.name)
        continue
      }
      const key = titleKey(title)
      // Two Letterboxd entries for one TMDB title (a re-release): the first one counts.
      if (done.has(key)) continue
      done.add(key)

      const entry = existing.get(key)
      if (!film.watched) {
        if (entry) {
          imported[entry.status].push(entry.uuid)
          result.unchanged++
          continue
        }
        const saved = await this.library.save({ user, title, status: 'watchlist' })
        imported[saved.status].push(saved.uuid)
        result.watchlist++
        continue
      }

      const rating = entry?.status === 'watched' && entry.rating !== null ? undefined : film.rating
      if (entry?.status === 'watched' && rating == null) {
        imported[entry.status].push(entry.uuid)
        result.unchanged++
        continue
      }
      const saved = await this.library.save({
        user,
        title,
        status: 'watched',
        rating: rating ?? undefined,
        watchedAt: film.watchedOn ? DateTime.fromISO(film.watchedOn) : undefined,
      })
      imported[saved.status].push(saved.uuid)
      result.watched++
      if (rating != null) result.rated++
    }

    for (const [status, uuids] of Object.entries(imported) as [LibraryStatus, string[]][]) {
      if (uuids.length === 0) continue
      const list = await this.lists.findOrCreateByName(user, status, 'Importé')
      await this.lists.addEntries(list, uuids)
    }

    return result
  }

  /**
   * The TMDB film for a Letterboxd one: same name and release year. Letterboxd and TMDB
   * sometimes disagree on the year by one (festival vs. release), hence the second try.
   */
  private async match(film: LetterboxdFilm, language: string): Promise<TitleSummary | null> {
    if (film.tmdb) {
      return withRetry(() =>
        this.catalog.details(film.tmdb!.mediaType, film.tmdb!.id, language)
      ).catch(() => null)
    }

    const search = (year?: number) =>
      withRetry(() =>
        this.catalog.search({ query: film.name, mediaType: 'movie', language, year })
      ).then((page) => page.results)

    if (!film.year) return (await search())[0] ?? null

    const exact = await search(film.year)
    if (exact[0]) return exact[0]
    const close = await search()
    return (
      close.find(
        (title) => title.releaseYear !== null && Math.abs(title.releaseYear - film.year!) <= 1
      ) ?? null
    )
  }
}

function weight(film: LetterboxdFilm) {
  return film.rating !== null ? 2 : film.watched ? 1 : 0
}

async function withRetry<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run()
  } catch {
    await new Promise((resolve) => setTimeout(resolve, 1000))
    return run()
  }
}

async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  map: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length)
  let next = 0
  const worker = async () => {
    while (next < items.length) {
      const index = next++
      results[index] = await map(items[index])
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker))
  return results
}
