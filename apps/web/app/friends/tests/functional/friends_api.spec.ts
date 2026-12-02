import emitter from '@adonisjs/core/services/emitter'
import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'

import Share from '#friends/models/share'
import User from '#users/models/user'
import { UserFactory } from '#users/database/factories/user'
import { fakeTmdb } from '#tests/helpers/tmdb'

async function bearer(user: User) {
  const token = await User.accessTokens.create(user)
  return token.value!.release()
}

test.group('API /api/v1 friends (mobile)', (group) => {
  let events: ReturnType<typeof emitter.fake>
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())
  group.each.setup(() => fakeTmdb([{ id: 550, title: 'Fight Club', genre_ids: [18] }]))
  group.each.setup(() => {
    events = emitter.fake()
    return () => emitter.restore()
  })

  test('une demande puis son acceptation rend amis', async ({ client, assert }) => {
    const [ana, bob] = await UserFactory.createMany(2)

    const request = await client
      .post('/api/v1/friends')
      .json({ username: `@${bob.username}` })
      .bearerToken(await bearer(ana))
    request.assertStatus(200)
    assert.equal(request.body().data.status, 'pending')

    const pending = await client.get('/api/v1/friends').bearerToken(await bearer(bob))
    const [incoming] = pending.body().data.incoming
    assert.equal(incoming.id, ana.uuid)

    const accept = await client
      .post(`/api/v1/friends/${incoming.friendshipId}/accept`)
      .bearerToken(await bearer(bob))
    accept.assertStatus(204)
    events.assertEmitted('friends:request_accepted', ({ data }) => data.requesterUuid === ana.uuid)

    const friends = await client.get('/api/v1/friends').bearerToken(await bearer(ana))
    assert.lengthOf(friends.body().data.friends, 1)
    // A friend never sees the other's email.
    assert.notProperty(friends.body().data.friends[0], 'email')
  })

  test('un pseudo inconnu est refusé', async ({ client }) => {
    const ana = await UserFactory.create()

    const response = await client
      .post('/api/v1/friends')
      .json({ username: 'personne' })
      .bearerToken(await bearer(ana))

    response.assertStatus(422)
  })

  test("on ne peut partager qu'avec ses amis", async ({ client, assert }) => {
    const [ana, bob] = await UserFactory.createMany(2)

    const refused = await client
      .post('/api/v1/shares')
      .json({ tmdbId: 550, mediaType: 'movie', recipients: [bob.uuid] })
      .bearerToken(await bearer(ana))
    refused.assertStatus(422)

    await client
      .post('/api/v1/friends')
      .json({ username: bob.username })
      .bearerToken(await bearer(ana))
    const pending = await client.get('/api/v1/friends').bearerToken(await bearer(bob))
    await client
      .post(`/api/v1/friends/${pending.body().data.incoming[0].friendshipId}/accept`)
      .bearerToken(await bearer(bob))

    const sent = await client
      .post('/api/v1/shares')
      .json({ tmdbId: 550, mediaType: 'movie', recipients: [bob.uuid], message: 'Regarde ça' })
      .bearerToken(await bearer(ana))
    sent.assertStatus(201)

    const share = await Share.findByOrFail({ recipientUuid: bob.uuid })
    assert.equal(share.title, 'Fight Club')
    assert.equal(share.message, 'Regarde ça')
  })
})
