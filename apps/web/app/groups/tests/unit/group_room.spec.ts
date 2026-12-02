import emitter from '@adonisjs/core/services/emitter'
import { test } from '@japa/runner'

import GroupRoomService, { GroupRoomException } from '#groups/services/group_room_service'
import type { Connection, RoomView, ServerMessage } from '#groups/types/group_room_service'
import type FriendshipService from '#friends/services/friendship_service'
import type RecommendationService from '#movies/services/recommendation_service'
import type { DeckCard, GroupDeckInput } from '#movies/types/recommendation_service'
import User from '#users/models/user'

function card(tmdbId: number): DeckCard {
  return {
    tmdbId,
    mediaType: 'movie',
    title: `Film ${tmdbId}`,
    originalTitle: null,
    overview: '',
    posterPath: `/p${tmdbId}.jpg`,
    backdropPath: null,
    releaseYear: 2020,
    genreIds: [35],
    voteAverage: 7,
    voteCount: 100,
    popularity: 1,
    pitch: null,
    match: 80,
    providers: [],
  }
}

const CARDS = Array.from({ length: 12 }, (_, index) => card(index + 1))

class FakeRecommendations {
  calls: GroupDeckInput[] = []
  async groupDeck(input: GroupDeckInput) {
    this.calls.push(input)
    return { cards: CARDS, aiRanked: true }
  }
}

function member(name: string) {
  const user = new User().merge({ email: `${name}@test.dev`, username: name })
  user.uuid = crypto.randomUUID()
  const inbox: ServerMessage[] = []
  const connection: Connection = { user, send: (message) => inbox.push(message) }
  const last = <T extends ServerMessage['type']>(type: T) =>
    inbox.filter((message) => message.type === type).at(-1) as
      Extract<ServerMessage, { type: T }> | undefined
  return {
    user,
    connection,
    inbox,
    last,
    room: () => last('state')!.room as RoomView,
    deck: () => last('deck')!.cards.map((entry) => `movie:${entry.tmdbId}`),
  }
}

type Member = ReturnType<typeof member>

/** Host opens the moods, everyone picks and confirms: the last one ready deals the round. */
async function playMoods(rooms: GroupRoomService, host: Member, moods: Record<string, string[]>) {
  rooms.start(host.user.uuid)
  const entries = Object.entries(moods)
  for (const [uuid, picked] of entries) rooms.setMoods(uuid, picked)
  for (const [uuid] of entries) await rooms.setReady(uuid, true)
}

class FakeFriendships {
  friends = new Map<string, string[]>()
  async friendUuids(user: User) {
    return this.friends.get(user.uuid) ?? []
  }
}

function setup() {
  const recommendations = new FakeRecommendations()
  const friendships = new FakeFriendships()
  const rooms = new GroupRoomService(
    recommendations as unknown as RecommendationService,
    friendships as unknown as FriendshipService
  )
  return { rooms, recommendations, friendships }
}

test.group('Group rooms', (group) => {
  let cleanup: (() => void) | null = null
  group.each.teardown(() => cleanup?.())

  test('chaque membre reçoit les mêmes titres dans un ordre différent', async ({ assert }) => {
    const { rooms, recommendations } = setup()
    cleanup = () => rooms.shutdown()
    const [alice, bob, chloe] = [member('alice'), member('bob'), member('chloe')]

    const code = rooms.create(alice.connection, 'movie')
    rooms.join(bob.connection, code)
    rooms.join(chloe.connection, code)
    await playMoods(rooms, alice, {
      [alice.user.uuid]: ['laugh', 'cozy'],
      [bob.user.uuid]: ['laugh'],
      [chloe.user.uuid]: ['thrill'],
    })

    assert.equal(alice.room().phase, 'voting')
    assert.deepEqual(recommendations.calls[0].moods[0], 'laugh')
    assert.lengthOf(recommendations.calls[0].users, 3)

    const orders = [alice.deck(), bob.deck(), chloe.deck()]
    for (const order of orders) assert.sameMembers(order, orders[0])
    assert.notDeepEqual(orders[0], orders[1])
    assert.notDeepEqual(orders[1], orders[2])
  })

  test('les votes des autres restent secrets, seule la progression est visible', async ({
    assert,
  }) => {
    const { rooms } = setup()
    cleanup = () => rooms.shutdown()
    const [alice, bob] = [member('alice'), member('bob')]
    const code = rooms.create(alice.connection, 'movie')
    rooms.join(bob.connection, code)
    await playMoods(rooms, alice, { [alice.user.uuid]: ['laugh'], [bob.user.uuid]: ['laugh'] })

    rooms.vote(alice.user.uuid, 'movie:1', true)

    const seenByBob = bob.room()
    assert.equal(seenByBob.members.find((entry) => entry.id === alice.user.uuid)!.answered, 1)
    assert.isNull(seenByBob.result)
    assert.notInclude(JSON.stringify(seenByBob), '"like"')
  })

  test('le premier titre aimé par tous gagne aussitôt', async ({ assert }) => {
    const { rooms } = setup()
    cleanup = () => rooms.shutdown()
    const [alice, bob] = [member('alice'), member('bob')]
    const code = rooms.create(alice.connection, 'movie')
    rooms.join(bob.connection, code)
    await playMoods(rooms, alice, { [alice.user.uuid]: ['thrill'], [bob.user.uuid]: ['thrill'] })

    rooms.vote(alice.user.uuid, 'movie:4', true)
    rooms.vote(bob.user.uuid, 'movie:2', true)
    assert.equal(alice.room().phase, 'voting')
    rooms.vote(bob.user.uuid, 'movie:4', true)

    const room = alice.room()
    assert.equal(room.phase, 'done')
    assert.isTrue(room.result!.unanimous)
    assert.equal(room.result!.winner!.tmdbId, 4)
  })

  test('sans unanimité, le plus aimé gagne quand tout le monde a fini', async ({ assert }) => {
    const { rooms } = setup()
    cleanup = () => rooms.shutdown()
    const [alice, bob, chloe] = [member('alice'), member('bob'), member('chloe')]
    const code = rooms.create(alice.connection, 'movie')
    rooms.join(bob.connection, code)
    rooms.join(chloe.connection, code)
    await playMoods(rooms, alice, {
      [alice.user.uuid]: ['laugh'],
      [bob.user.uuid]: ['laugh'],
      [chloe.user.uuid]: ['laugh'],
    })

    const likes: Record<string, number[]> = {
      [alice.user.uuid]: [3, 5],
      [bob.user.uuid]: [5],
      [chloe.user.uuid]: [3, 7],
    }
    for (const [uuid, liked] of Object.entries(likes)) {
      for (const entry of CARDS)
        rooms.vote(uuid, `movie:${entry.tmdbId}`, liked.includes(entry.tmdbId))
    }

    const result = alice.room().result!
    assert.isFalse(result.unanimous)
    // 3 and 5 both have two likes: the deck's order (3 first) breaks the tie.
    assert.equal(result.winner!.tmdbId, 3)
    assert.deepEqual(
      result.ranking.map((entry) => [entry.card.tmdbId, entry.likes]),
      [
        [3, 2],
        [5, 2],
        [7, 1],
      ]
    )
  })

  test('l’hôte peut passer en mode niche, seulement dans le salon', async ({ assert }) => {
    const { rooms, recommendations } = setup()
    cleanup = () => rooms.shutdown()
    const [alice, bob] = [member('alice'), member('bob')]
    const code = rooms.create(alice.connection, 'movie')
    rooms.join(bob.connection, code)

    assert.throws(() => rooms.setNiche(bob.user.uuid, true))
    rooms.setNiche(alice.user.uuid, true)
    assert.isTrue(bob.room().niche)

    await playMoods(rooms, alice, { [alice.user.uuid]: ['laugh'], [bob.user.uuid]: ['laugh'] })
    assert.isTrue(recommendations.calls[0].niche)

    rooms.setNiche(alice.user.uuid, false)
    assert.isTrue(alice.room().niche)
  })

  test('10 membres maximum, et seul l’hôte lance', ({ assert }) => {
    const { rooms } = setup()
    cleanup = () => rooms.shutdown()
    const host = member('host')
    const code = rooms.create(host.connection, 'movie')
    const guests = Array.from({ length: 9 }, (_, index) => member(`guest${index}`))
    for (const guest of guests) rooms.join(guest.connection, code)

    assert.throws(() => rooms.join(member('late').connection, code), /complet/)
    assert.throws(() => rooms.start(guests[0].user.uuid), GroupRoomException)
  })

  test('on attend tout le monde, puis chacun choisit son humeur avant que le vote parte', async ({
    assert,
  }) => {
    const { rooms, recommendations } = setup()
    cleanup = () => rooms.shutdown()
    const [alice, bob, chloe] = [member('alice'), member('bob'), member('chloe')]
    const code = rooms.create(alice.connection, 'movie')
    assert.throws(() => rooms.start(alice.user.uuid), /au moins deux/)

    rooms.join(bob.connection, code)
    // Moods only open once the host starts.
    rooms.setMoods(bob.user.uuid, ['laugh'])
    assert.isEmpty(bob.room().members[1].moods)

    rooms.start(alice.user.uuid)
    assert.equal(bob.room().phase, 'moods')
    assert.throws(() => rooms.join(chloe.connection, code), /commencé/)

    await assert.rejects(() => rooms.setReady(bob.user.uuid, true), /humeur/)
    rooms.setMoods(bob.user.uuid, ['laugh'])
    await rooms.setReady(bob.user.uuid, true)
    assert.equal(alice.room().phase, 'moods')
    assert.isTrue(alice.room().members[1].ready)
    assert.lengthOf(recommendations.calls, 0)

    rooms.setMoods(alice.user.uuid, ['cozy'])
    await rooms.setReady(alice.user.uuid, true)
    assert.equal(alice.room().phase, 'voting')
    assert.lengthOf(recommendations.calls, 1)
  })

  test('un tour de plus repart des humeurs', async ({ assert }) => {
    const { rooms } = setup()
    cleanup = () => rooms.shutdown()
    const [alice, bob] = [member('alice'), member('bob')]
    const code = rooms.create(alice.connection, 'movie')
    rooms.join(bob.connection, code)
    await playMoods(rooms, alice, { [alice.user.uuid]: ['laugh'], [bob.user.uuid]: ['laugh'] })
    rooms.vote(alice.user.uuid, 'movie:1', true)
    rooms.vote(bob.user.uuid, 'movie:1', true)
    assert.equal(alice.room().phase, 'done')

    rooms.again(alice.user.uuid)
    const room = bob.room()
    assert.equal(room.phase, 'moods')
    assert.isTrue(room.members.every((entry) => !entry.ready))
    assert.isNull(room.result)
  })

  test('si l’hôte part, le plus ancien prend la main et son départ peut conclure', async ({
    assert,
  }) => {
    const { rooms } = setup()
    cleanup = () => rooms.shutdown()
    const [alice, bob, chloe] = [member('alice'), member('bob'), member('chloe')]
    const code = rooms.create(alice.connection, 'movie')
    rooms.join(bob.connection, code)
    rooms.join(chloe.connection, code)
    await playMoods(rooms, alice, {
      [alice.user.uuid]: ['laugh'],
      [bob.user.uuid]: ['laugh'],
      [chloe.user.uuid]: ['laugh'],
    })

    rooms.vote(bob.user.uuid, 'movie:6', true)
    rooms.vote(chloe.user.uuid, 'movie:6', true)
    rooms.leave(alice.user.uuid)

    const room = bob.room()
    assert.isTrue(room.members.find((entry) => entry.id === bob.user.uuid)!.host)
    assert.equal(room.phase, 'done')
    assert.equal(room.result!.winner!.tmdbId, 6)
    assert.equal(alice.inbox.at(-1)!.type, 'left')
  })

  test('une reconnexion retrouve sa place et ses réponses', async ({ assert }) => {
    const { rooms } = setup()
    cleanup = () => rooms.shutdown()
    const [alice, bob] = [member('alice'), member('bob')]
    const code = rooms.create(alice.connection, 'movie')
    rooms.join(bob.connection, code)
    await playMoods(rooms, alice, { [alice.user.uuid]: ['laugh'], [bob.user.uuid]: ['laugh'] })
    const order = bob.deck()
    rooms.vote(bob.user.uuid, order[0], false)

    rooms.disconnect(bob.connection)
    assert.isFalse(alice.room().members.find((entry) => entry.id === bob.user.uuid)!.connected)

    const inbox: ServerMessage[] = []
    rooms.resume({ user: bob.user, send: (message) => inbox.push(message) })
    const deck = inbox.find((message) => message.type === 'deck') as Extract<
      ServerMessage,
      { type: 'deck' }
    >
    assert.deepEqual(
      deck.cards.map((entry) => `movie:${entry.tmdbId}`),
      order
    )
    assert.deepEqual(deck.answered, [order[0]])
  })

  test('on invite ses amis une seule fois, et seulement eux', async ({ assert }) => {
    const { rooms, friendships } = setup()
    const events = emitter.fake()
    cleanup = () => {
      emitter.restore()
      rooms.shutdown()
    }
    const [alice, bob, stranger] = [member('alice'), member('bob'), member('stranger')]
    friendships.friends.set(alice.user.uuid, [bob.user.uuid])
    const code = rooms.create(alice.connection, 'tv')

    await rooms.invite(alice.user.uuid, [bob.user.uuid, stranger.user.uuid])
    events.assertEmitted(
      'groups:invited',
      ({ data }) => data.code === code && data.inviteeUuids.join() === bob.user.uuid
    )
    assert.deepEqual(alice.room().invited, [bob.user.uuid])

    await rooms.invite(alice.user.uuid, [bob.user.uuid])
    events.assertEmittedCount('groups:invited', 1)

    rooms.join(bob.connection, code)
    assert.isEmpty(alice.room().invited)

    rooms.start(alice.user.uuid)
    await assert.rejects(() => rooms.invite(alice.user.uuid, [bob.user.uuid]), /lancé/)
  })
})
