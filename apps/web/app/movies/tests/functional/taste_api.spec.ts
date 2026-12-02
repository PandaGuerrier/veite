import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'

import TasteProfile from '#movies/models/taste_profile'
import TasteSample from '#movies/models/taste_sample'
import User from '#users/models/user'
import { UserFactory } from '#users/database/factories/user'
import { fakeTmdb } from '#tests/helpers/tmdb'

const ITEMS = Array.from({ length: 12 }, (_, index) => ({
  id: 200 + index,
  title: `Titre ${index}`,
  genre_ids: index % 2 ? [35] : [18],
  release_date: '2010-05-01',
  providers: index === 1 ? [8, 337] : [],
}))

async function bearer(user: User) {
  const token = await User.accessTokens.create(user)
  return token.value!.release()
}

const SAMPLES = ITEMS.slice(0, 10).map((item, index) => ({
  tmdbId: item.id,
  mediaType: 'movie',
  liked: index % 2 === 1,
}))

test.group('API /api/v1 taste onboarding', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())
  group.each.setup(() => fakeTmdb(ITEMS))

  test('GET /tastes lists eras and tastes', async ({ client, assert }) => {
    const user = await UserFactory.create()
    const response = await client.get('/api/v1/tastes').bearerToken(await bearer(user))

    response.assertStatus(200)
    assert.lengthOf(response.body().data.eras, 3)
    assert.equal(response.body().data.maxTastes, 6)
  })

  test('GET /taste/samples gives 10 titles at most', async ({ client, assert }) => {
    const user = await UserFactory.create()
    const response = await client
      .get('/api/v1/taste/samples')
      .qs({ eras: 'mid', tastes: 'comedy,drama' })
      .bearerToken(await bearer(user))

    response.assertStatus(200)
    const keys = response.body().data.map((t: any) => `${t.mediaType}:${t.tmdbId}`)
    assert.isAtMost(keys.length, 10)
    assert.isAbove(keys.length, 0)
    assert.lengthOf(new Set(keys), keys.length)
  })

  test('PUT /taste saves the answers without touching the library', async ({ client, assert }) => {
    const user = await UserFactory.create()
    const token = await bearer(user)

    const response = await client
      .put('/api/v1/taste')
      .json({ eras: ['mid', 'recent'], tastes: ['comedy'], providers: [], samples: SAMPLES })
      .bearerToken(token)

    response.assertStatus(200)
    response.assertBodyContains({ data: { tasteCompleted: true } })
    assert.lengthOf(await TasteSample.query().where('user_uuid', user.uuid), 10)

    const library = await client.get('/api/v1/library').bearerToken(token)
    assert.lengthOf(library.body().data, 0)

    const me = await client.get('/api/v1/auth/me').bearerToken(token)
    me.assertBodyContains({ data: { tasteCompleted: true } })
  })

  test('PUT /taste refuses more than 6 tastes', async ({ client }) => {
    const user = await UserFactory.create()
    const response = await client
      .put('/api/v1/taste')
      .json({
        eras: ['old'],
        tastes: ['comedy', 'drama', 'action', 'horror', 'scifi', 'fantasy', 'western'],
        providers: [],
        samples: SAMPLES,
      })
      .bearerToken(await bearer(user))
      .accept('json')

    response.assertStatus(422)
  })

  test('the deck deals the evaluated titles, tagged with the user platforms', async ({
    client,
    assert,
  }) => {
    const user = await UserFactory.create()
    const token = await bearer(user)
    await client
      .put('/api/v1/taste')
      .json({ eras: ['mid'], tastes: ['comedy'], providers: ['netflix'], samples: SAMPLES })
      .bearerToken(token)

    const response = await client
      .get('/api/v1/deck')
      .qs({ moods: 'laugh', mediaType: 'movie', limit: 30 })
      .bearerToken(token)

    response.assertStatus(200)
    const ids = response.body().data.cards.map((card: { tmdbId: number }) => card.tmdbId)
    assert.include(ids, 201)

    // Tagged with the user's platforms only: Disney+ streams it too, but they don't have it.
    const card = response.body().data.cards.find((c: { tmdbId: number }) => c.tmdbId === 201)
    assert.deepEqual(card.providers, [{ key: 'netflix', name: 'Netflix', logoPath: null }])
  })

  test('PUT /taste/providers changes only the platforms', async ({ client, assert }) => {
    const user = await UserFactory.create()
    const token = await bearer(user)
    await client
      .put('/api/v1/taste')
      .json({ eras: ['mid'], tastes: ['comedy'], providers: ['netflix'], samples: SAMPLES })
      .bearerToken(token)

    const response = await client
      .put('/api/v1/taste/providers')
      .json({ providers: ['disney', 'canal'] })
      .bearerToken(token)

    response.assertStatus(200)
    const read = await client.get('/api/v1/taste/providers').bearerToken(token)
    assert.deepEqual(read.body().data.providers, ['disney', 'canal'])
    const profile = await TasteProfile.findByOrFail('user_uuid', user.uuid)
    assert.deepEqual(profile.tastes, ['comedy'])
  })

  test('PUT /taste/providers refuses an unknown platform', async ({ client }) => {
    const user = await UserFactory.create()
    const response = await client
      .put('/api/v1/taste/providers')
      .json({ providers: ['myspace'] })
      .bearerToken(await bearer(user))
      .accept('json')

    response.assertStatus(422)
  })

  test('DELETE /taste sends the user back through the onboarding', async ({ client }) => {
    const user = await UserFactory.create()
    const token = await bearer(user)
    await client
      .put('/api/v1/taste')
      .json({ eras: ['mid'], tastes: ['comedy'], providers: [], samples: SAMPLES })
      .bearerToken(token)

    const response = await client.delete('/api/v1/taste').bearerToken(token)

    response.assertStatus(200)
    response.assertBodyContains({ data: { tasteCompleted: false } })
  })
})
