import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'

import LibraryEntry from '#movies/models/library_entry'
import User from '#users/models/user'
import { UserFactory } from '#users/database/factories/user'
import { fakeTmdb } from '#tests/helpers/tmdb'

const ITEMS = [
  { id: 101, title: 'La comédie', genre_ids: [35] },
  { id: 102, title: 'Le drame', genre_ids: [18] },
  { id: 103, title: 'Autre comédie', genre_ids: [35, 10749] },
]

async function bearer(user: User) {
  const token = await User.accessTokens.create(user)
  return token.value!.release()
}

test.group('API /api/v1 movies (mobile)', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())
  group.each.setup(() => fakeTmdb(ITEMS))

  test('les routes exigent un token', async ({ client }) => {
    const response = await client.get('/api/v1/deck').qs({ moods: 'laugh', mediaType: 'movie' })
    response.assertStatus(401)
  })

  test('GET /deck propose des titres et exclut ceux déjà vus', async ({ client, assert }) => {
    const user = await UserFactory.create()
    await LibraryEntry.create({
      userUuid: user.uuid,
      tmdbId: 101,
      mediaType: 'movie',
      status: 'watched',
      title: 'La comédie',
      genreIds: [35],
    })

    const response = await client
      .get('/api/v1/deck')
      .qs({ moods: 'laugh', mediaType: 'movie' })
      .bearerToken(await bearer(user))

    response.assertStatus(200)
    const ids = response.body().data.cards.map((card: { tmdbId: number }) => card.tmdbId)
    assert.notInclude(ids, 101)
    assert.include(ids, 103)
    // No AI provider configured in tests: the plain scoring answers.
    assert.isFalse(response.body().data.aiRanked)
  })

  test('POST /swipes à droite ajoute à la liste « à voir »', async ({ client, assert }) => {
    const user = await UserFactory.create()

    const response = await client
      .post('/api/v1/swipes')
      .json({ tmdbId: 103, mediaType: 'movie', direction: 'right', moods: ['laugh'] })
      .bearerToken(await bearer(user))

    response.assertStatus(204)
    const entry = await LibraryEntry.findByOrFail({ userUuid: user.uuid, tmdbId: 103 })
    assert.equal(entry.status, 'watchlist')
    assert.equal(entry.title, 'Autre comédie')
  })

  test('PUT /library note un titre vu', async ({ client, assert }) => {
    const user = await UserFactory.create()

    const response = await client
      .put('/api/v1/library/movie/102')
      .json({ status: 'watched', rating: 9 })
      .bearerToken(await bearer(user))

    response.assertStatus(200)
    assert.equal(response.body().data.rating, 9)
    assert.isNotNull(response.body().data.watchedAt)

    const list = await client
      .get('/api/v1/library')
      .qs({ status: 'watched' })
      .bearerToken(await bearer(user))
    assert.lengthOf(list.body().data, 1)
  })

  test('PUT /library refuse une note hors 1–10', async ({ client }) => {
    const user = await UserFactory.create()

    const response = await client
      .put('/api/v1/library/movie/102')
      .json({ status: 'watched', rating: 11 })
      .bearerToken(await bearer(user))
      .accept('json')

    response.assertStatus(422)
  })

  test("GET /titles/:type/:id choisit la bande-annonce (VF d'abord)", async ({
    client,
    assert,
  }) => {
    const youtube = { site: 'YouTube', official: true, published_at: '2024-01-01T00:00:00Z' }
    fakeTmdb([
      {
        id: 301,
        title: 'Avec bandes-annonces',
        videos: [
          { ...youtube, key: 'teaser-fr', name: 'Teaser VF', type: 'Teaser', iso_639_1: 'fr' },
          { ...youtube, key: 'trailer-en', name: 'Trailer', type: 'Trailer', iso_639_1: 'en' },
          {
            ...youtube,
            key: 'trailer-fr',
            name: 'Bande-annonce VF',
            type: 'Trailer',
            iso_639_1: 'fr',
          },
          {
            ...youtube,
            key: 'vimeo',
            name: 'Vimeo',
            type: 'Trailer',
            iso_639_1: 'fr',
            site: 'Vimeo',
          },
        ],
      },
      { id: 302, title: 'Sans vidéo', videos: [] },
      {
        id: 303,
        title: 'Seulement en anglais',
        videos: [
          { ...youtube, key: 'teaser-fr', name: 'Teaser VF', type: 'Teaser', iso_639_1: 'fr' },
          { ...youtube, key: 'trailer-en', name: 'Trailer', type: 'Trailer', iso_639_1: 'en' },
        ],
      },
    ])
    const token = await bearer(await UserFactory.create())

    const withTrailer = await client.get('/api/v1/titles/movie/301').bearerToken(token)
    withTrailer.assertStatus(200)
    assert.deepEqual(withTrailer.body().data.trailer, {
      key: 'trailer-fr',
      name: 'Bande-annonce VF',
    })

    // A trailer beats a teaser, even when only the teaser is in the user's language.
    const englishOnly = await client.get('/api/v1/titles/movie/303').bearerToken(token)
    assert.equal(englishOnly.body().data.trailer.key, 'trailer-en')

    const without = await client.get('/api/v1/titles/movie/302').bearerToken(token)
    assert.isNull(without.body().data.trailer)
  })

  test('GET /titles/:type/:id/similar donne la saga et des titres proches pas encore vus', async ({
    client,
    assert,
  }) => {
    const restore = fakeTmdb([
      {
        id: 201,
        title: 'Saga 1',
        genre_ids: [12],
        release_date: '2001-01-01',
        belongs_to_collection: { id: 9, name: 'La saga' },
      },
      {
        id: 202,
        title: 'Saga 2',
        genre_ids: [12],
        release_date: '2003-01-01',
        belongs_to_collection: { id: 9, name: 'La saga' },
      },
      { id: 203, title: 'Pareil', genre_ids: [12] },
      { id: 204, title: 'Déjà vu', genre_ids: [12] },
    ])
    const user = await UserFactory.create()
    for (const [tmdbId, title] of [
      [201, 'Saga 1'],
      [204, 'Déjà vu'],
    ] as const) {
      await LibraryEntry.create({
        userUuid: user.uuid,
        tmdbId,
        mediaType: 'movie',
        status: 'watched',
        title,
        genreIds: [12],
      })
    }

    const response = await client
      .get('/api/v1/titles/movie/201/similar')
      .bearerToken(await bearer(user))

    response.assertStatus(200)
    const { saga, alike } = response.body().data
    assert.equal(saga.name, 'La saga')
    assert.deepEqual(
      saga.titles.map((t: { tmdbId: number; watched: boolean }) => [t.tmdbId, t.watched]),
      [
        [201, true],
        [202, false],
      ]
    )
    assert.deepEqual(
      alike.map((t: { tmdbId: number }) => t.tmdbId),
      [203]
    )
    restore()
  })

  test('GET /similar groupe les suggestions par titre vu', async ({ client, assert }) => {
    const user = await UserFactory.create()
    await LibraryEntry.create({
      userUuid: user.uuid,
      tmdbId: 101,
      mediaType: 'movie',
      status: 'watched',
      rating: 9,
      title: 'La comédie',
      genreIds: [35],
    })

    const response = await client.get('/api/v1/similar').bearerToken(await bearer(user))

    response.assertStatus(200)
    const [group] = response.body().data
    assert.equal(group.source.tmdbId, 101)
    assert.notInclude(
      group.alike.map((t: { tmdbId: number }) => t.tmdbId),
      101
    )
  })
})
