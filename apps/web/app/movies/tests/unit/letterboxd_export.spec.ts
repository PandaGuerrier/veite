import { deflateRawSync } from 'node:zlib'

import { test } from '@japa/runner'

import {
  filmsFromExport,
  filmsFromRss,
  parseCsv,
  readZip,
} from '#movies/services/letterboxd_export'

/** A minimal zip writer, enough to feed `readZip` like Letterboxd's export does. */
function zip(entries: Record<string, string>) {
  const locals: Buffer[] = []
  const centrals: Buffer[] = []
  let offset = 0
  for (const [name, text] of Object.entries(entries)) {
    const nameBytes = Buffer.from(name)
    const data = deflateRawSync(Buffer.from(text))
    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50, 0)
    local.writeUInt16LE(8, 8)
    local.writeUInt32LE(data.length, 18)
    local.writeUInt16LE(nameBytes.length, 26)
    const central = Buffer.alloc(46)
    central.writeUInt32LE(0x02014b50, 0)
    central.writeUInt16LE(8, 10)
    central.writeUInt32LE(data.length, 20)
    central.writeUInt16LE(nameBytes.length, 28)
    central.writeUInt32LE(offset, 42)
    locals.push(local, nameBytes, data)
    centrals.push(central, nameBytes)
    offset += 30 + nameBytes.length + data.length
  }
  const directory = Buffer.concat(centrals)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0)
  end.writeUInt16LE(Object.keys(entries).length, 8)
  end.writeUInt16LE(Object.keys(entries).length, 10)
  end.writeUInt32LE(directory.length, 12)
  end.writeUInt32LE(offset, 16)
  return Buffer.concat([...locals, directory, end])
}

const WATCHED = `Date,Name,Year,Letterboxd URI
2023-01-04,Parasite,2019,https://boxd.it/hTha
2023-02-10,"Crouching Tiger, Hidden Dragon",2000,https://boxd.it/1Gq0
`
const RATINGS = `Date,Name,Year,Letterboxd URI,Rating
2023-01-04,Parasite,2019,https://boxd.it/hTha,4.5
`
const DIARY = `Date,Name,Year,Letterboxd URI,Rating,Rewatch,Tags,Watched Date
2023-01-04,Parasite,2019,https://letterboxd.com/me/film/parasite-2019/,4.5,,,2022-12-31
`
const WATCHLIST = `Date,Name,Year,Letterboxd URI
2023-03-01,Perfect Days,2023,https://boxd.it/AbCd
`

test.group('Letterboxd export', () => {
  test('parse quoted CSV fields', ({ assert }) => {
    const rows = parseCsv('﻿Name,Year\r\n"Say ""hi"", Bob",2001\r\n')
    assert.deepEqual(rows, [{ Name: 'Say "hi", Bob', Year: '2001' }])
  })

  test('read the export zip, ignoring deleted and liked lists', ({ assert }) => {
    const files = readZip(
      zip({
        'watched.csv': WATCHED,
        'ratings.csv': RATINGS,
        'deleted/watched.csv': 'Date,Name,Year\n2020-01-01,Gone,2010\n',
        'likes/films.csv': 'Date,Name,Year\n',
        'profile.csv': 'Username\nme\n',
      })
    )
    assert.sameMembers([...files.keys()], ['watched.csv', 'ratings.csv'])
    assert.include(files.get('watched.csv')!, 'Crouching Tiger')
  })

  test('fold the lists into one entry per film', ({ assert }) => {
    const films = filmsFromExport(
      new Map([
        ['watched.csv', WATCHED],
        ['ratings.csv', RATINGS],
        ['diary.csv', DIARY],
        ['watchlist.csv', WATCHLIST],
      ])
    )

    assert.deepEqual(
      films.find((film) => film.name === 'Parasite'),
      {
        name: 'Parasite',
        year: 2019,
        watched: true,
        watchlist: false,
        rating: 9,
        watchedOn: '2022-12-31',
      }
    )
    assert.deepInclude(films, {
      name: 'Crouching Tiger, Hidden Dragon',
      year: 2000,
      watched: true,
      watchlist: false,
      rating: null,
      watchedOn: '2023-02-10',
    })
    assert.deepInclude(films, {
      name: 'Perfect Days',
      year: 2023,
      watched: false,
      watchlist: true,
      rating: null,
      watchedOn: null,
    })
  })

  test('read the films of a profile RSS feed, newest rating first', ({ assert }) => {
    const feed = `<rss><channel>
      <item><letterboxd:watchedDate>2026-11-30</letterboxd:watchedDate>
        <letterboxd:filmTitle>I Play Rocky</letterboxd:filmTitle><letterboxd:filmYear>2026</letterboxd:filmYear>
        <letterboxd:memberRating>3.5</letterboxd:memberRating><tmdb:movieId>1286656</tmdb:movieId></item>
      <item><letterboxd:watchedDate>2026-10-01</letterboxd:watchedDate>
        <letterboxd:filmTitle>I Play Rocky</letterboxd:filmTitle><letterboxd:filmYear>2026</letterboxd:filmYear>
        <letterboxd:memberRating>2.0</letterboxd:memberRating><tmdb:movieId>1286656</tmdb:movieId></item>
      <item><letterboxd:filmTitle>VisionQuest</letterboxd:filmTitle><letterboxd:filmYear>2026</letterboxd:filmYear>
        <tmdb:tvId>213375</tmdb:tvId></item>
      <item><title>Oscars list</title><guid>letterboxd-list-1</guid></item>
    </channel></rss>`

    assert.deepEqual(filmsFromRss(feed), [
      {
        name: 'I Play Rocky',
        year: 2026,
        watched: true,
        watchlist: false,
        rating: 7,
        watchedOn: '2026-10-01',
        tmdb: { id: 1286656, mediaType: 'movie' },
      },
      {
        name: 'VisionQuest',
        year: 2026,
        watched: true,
        watchlist: false,
        rating: null,
        watchedOn: null,
        tmdb: { id: 213375, mediaType: 'tv' },
      },
    ])
  })
})
