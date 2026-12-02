import { inflateRawSync } from 'node:zlib'

import LetterboxdExportException from '#movies/exceptions/letterboxd_export_exception'
import type { LetterboxdFilm } from '#movies/types/letterboxd_import_service'

/** A Letterboxd export is a few small CSVs: anything bigger once inflated is not one. */
const MAX_INFLATED_BYTES = 50 * 1024 * 1024

const EXPORT_FILES = ['watched.csv', 'ratings.csv', 'watchlist.csv', 'diary.csv'] as const
type ExportFile = (typeof EXPORT_FILES)[number]

/**
 * Reads the CSVs we use out of the zip Letterboxd hands out (Settings → Data → Export).
 * Node has inflate but no zip reader, and the format is simple enough to walk by hand:
 * the central directory at the end lists every entry with its offset.
 */
export function readZip(buffer: Buffer): Map<string, string> {
  let eocd = -1
  // The end-of-central-directory record sits in the last 22 bytes + an optional 64 KB comment.
  for (let i = buffer.length - 22; i >= Math.max(0, buffer.length - 22 - 0xffff); i--) {
    if (buffer.readUInt32LE(i) === 0x06054b50) {
      eocd = i
      break
    }
  }
  if (eocd === -1) throw new LetterboxdExportException('movies.import.errors.invalid')

  const count = buffer.readUInt16LE(eocd + 10)
  let offset = buffer.readUInt32LE(eocd + 16)
  const files = new Map<string, string>()
  let inflated = 0

  for (let n = 0; n < count; n++) {
    if (buffer.readUInt32LE(offset) !== 0x02014b50)
      throw new LetterboxdExportException('movies.import.errors.invalid')
    const method = buffer.readUInt16LE(offset + 10)
    const compressedSize = buffer.readUInt32LE(offset + 20)
    const nameLength = buffer.readUInt16LE(offset + 28)
    const extraLength = buffer.readUInt16LE(offset + 30)
    const commentLength = buffer.readUInt16LE(offset + 32)
    const localOffset = buffer.readUInt32LE(offset + 42)
    const name = buffer.toString('utf8', offset + 46, offset + 46 + nameLength)
    offset += 46 + nameLength + extraLength + commentLength

    const file = exportFileName(name)
    // Same file found twice (a re-zipped folder): the shallowest path wins.
    if (!file || files.has(file)) continue

    const dataStart =
      localOffset +
      30 +
      buffer.readUInt16LE(localOffset + 26) +
      buffer.readUInt16LE(localOffset + 28)
    const data = buffer.subarray(dataStart, dataStart + compressedSize)
    const content =
      method === 0
        ? data
        : method === 8
          ? inflateRawSync(data, { maxOutputLength: MAX_INFLATED_BYTES - inflated })
          : null
    if (!content) throw new LetterboxdExportException('movies.import.errors.invalid')
    inflated += content.length
    files.set(file, content.toString('utf8'))
  }

  return files
}

/**
 * The export's root CSVs, also when the zip was re-made from the unzipped folder.
 * `deleted/`, `orphaned/` and `likes/` hold files of the same names that are not the library.
 */
function exportFileName(path: string): ExportFile | null {
  const parts = path.split('/')
  const base = parts.pop()!.toLowerCase()
  if (
    parts.some((dir) => ['deleted', 'orphaned', 'likes', '__macosx'].includes(dir.toLowerCase()))
  ) {
    return null
  }
  return (EXPORT_FILES as readonly string[]).includes(base) ? (base as ExportFile) : null
}

/** RFC 4180: quoted fields may hold commas, quotes ("") and line breaks. */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  const input = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text

  for (let i = 0; i < input.length; i++) {
    const char = input[i]
    if (quoted) {
      if (char === '"' && input[i + 1] === '"') {
        field += '"'
        i++
      } else if (char === '"') {
        quoted = false
      } else {
        field += char
      }
    } else if (char === '"') {
      quoted = true
    } else if (char === ',') {
      row.push(field)
      field = ''
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && input[i + 1] === '\n') i++
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else {
      field += char
    }
  }
  if (field !== '' || row.length > 0) {
    row.push(field)
    rows.push(row)
  }

  const [header, ...body] = rows.filter((cells) => cells.some((cell) => cell.trim() !== ''))
  if (!header) return []
  return body.map((cells) =>
    Object.fromEntries(header.map((column, index) => [column.trim(), cells[index]?.trim() ?? '']))
  )
}

/** A bare CSV upload: its file name says which list it is. */
export function csvFileName(clientName: string): ExportFile | null {
  return exportFileName(clientName)
}

function isoDate(value: string | undefined): string | null {
  return value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null
}

/**
 * Folds the export's lists into one entry per film. Letterboxd rates 0.5 to 5 stars, Moviess
 * 1 to 10 shown as 5 stars with halves: doubling keeps the stars the user gave.
 */
export function filmsFromExport(files: Map<string, string>): LetterboxdFilm[] {
  const films = new Map<string, LetterboxdFilm>()
  const film = (row: Record<string, string>) => {
    const name = row.Name
    if (!name) return null
    const year = Number.parseInt(row.Year, 10) || null
    // Diary rows link to the diary entry, not the film: name + year is the only shared key.
    const key = `${name.toLowerCase()}|${year ?? ''}`
    let current = films.get(key)
    if (!current) {
      current = { name, year, watched: false, watchlist: false, rating: null, watchedOn: null }
      films.set(key, current)
    }
    return current
  }
  const rows = (file: ExportFile) => (files.has(file) ? parseCsv(files.get(file)!) : [])

  for (const row of rows('watchlist.csv')) {
    const current = film(row)
    if (current) current.watchlist = true
  }
  for (const row of rows('watched.csv')) {
    const current = film(row)
    if (!current) continue
    current.watched = true
    current.watchedOn ??= isoDate(row.Date)
  }
  for (const row of rows('diary.csv')) {
    const current = film(row)
    if (!current) continue
    current.watched = true
    // Moviess keeps the first watch: the earliest diary date wins over the logging date.
    const date = isoDate(row['Watched Date']) ?? isoDate(row.Date)
    if (date && (!current.watchedOn || date < current.watchedOn)) current.watchedOn = date
  }
  for (const row of rows('ratings.csv')) {
    const current = film(row)
    const stars = Number.parseFloat(row.Rating)
    if (!current || !(stars > 0)) continue
    current.watched = true
    current.rating = Math.min(10, Math.max(1, Math.round(stars * 2)))
  }

  return [...films.values()]
}

function xmlText(item: string, tag: string): string | null {
  const match = new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`).exec(item)
  if (!match) return null
  return match[1]
    .replace(/^<!\[CDATA\[|\]\]>$/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .trim()
}

/**
 * The films of a profile's public RSS feed: its latest diary entries (up to 50 to 100),
 * with their TMDB id. Lists and other activities in the feed are skipped.
 */
export function filmsFromRss(xml: string): LetterboxdFilm[] {
  const films = new Map<string, LetterboxdFilm>()
  for (const item of xml.split('<item>').slice(1)) {
    const name = xmlText(item, 'letterboxd:filmTitle')
    if (!name) continue
    const year = Number.parseInt(xmlText(item, 'letterboxd:filmYear') ?? '', 10) || null
    const movieId = Number(xmlText(item, 'tmdb:movieId'))
    const tvId = Number(xmlText(item, 'tmdb:tvId'))
    const stars = Number.parseFloat(xmlText(item, 'letterboxd:memberRating') ?? '')
    const watchedOn = isoDate(xmlText(item, 'letterboxd:watchedDate') ?? undefined)

    const key = movieId
      ? `movie:${movieId}`
      : tvId
        ? `tv:${tvId}`
        : `${name.toLowerCase()}|${year ?? ''}`
    const current = films.get(key) ?? {
      name,
      year,
      watched: true,
      watchlist: false,
      rating: null,
      watchedOn: null,
      ...(movieId
        ? { tmdb: { id: movieId, mediaType: 'movie' as const } }
        : tvId
          ? { tmdb: { id: tvId, mediaType: 'tv' as const } }
          : {}),
    }
    // The feed is newest first: the last rating met is the oldest, keep the first one.
    if (current.rating === null && stars > 0)
      current.rating = Math.min(10, Math.max(1, Math.round(stars * 2)))
    if (watchedOn && (!current.watchedOn || watchedOn < current.watchedOn))
      current.watchedOn = watchedOn
    films.set(key, current)
  }
  return [...films.values()]
}
