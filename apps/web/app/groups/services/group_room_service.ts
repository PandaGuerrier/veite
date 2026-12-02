import { randomInt } from 'node:crypto'

import app from '@adonisjs/core/services/app'
import emitter from '@adonisjs/core/services/emitter'
import logger from '@adonisjs/core/services/logger'

import FriendshipService, { displayName } from '#friends/services/friendship_service'
import type { MediaType } from '#movies/enums/media_type'
import { isMood, type Mood } from '#movies/enums/mood'
import { tmdbLanguage } from '#movies/services/catalog_service'
import RecommendationService from '#movies/services/recommendation_service'
import type { DeckCard } from '#movies/types/recommendation_service'
import type {
  Connection,
  MemberView,
  RoomPhase,
  RoomResult,
  RoomView,
  ServerMessage,
} from '#groups/types/group_room_service'
import type User from '#users/models/user'

export const MAX_MEMBERS = 10
// One in development, to try a whole round alone; two everywhere else, tests included.
export const MIN_MEMBERS = app.inDev ? 1 : 2
const MAX_MOODS = 3
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
/** A member who drops (tunnel, app in background) keeps their seat this long. */
const RECONNECT_GRACE_MS = 60_000
/** Rooms nobody touched for this long are dropped, whatever their state. */
const IDLE_TTL_MS = 2 * 60 * 60_000
const RANKING_SIZE = 5
/** Pending invites per room: enough for a full group, not a way to spam a friends list. */
const MAX_PENDING_INVITES = 20

interface Member {
  user: User
  connections: Set<Connection>
  moods: Mood[]
  ready: boolean
  order: string[]
  joinedAt: number
  dropTimer: NodeJS.Timeout | null
}

interface Room {
  code: string
  phase: RoomPhase
  mediaType: MediaType
  /** Lesser-known titles only, set by the host in the lobby. */
  niche: boolean
  hostUuid: string
  members: Map<string, Member>
  /** Friends invited from the app, until they join; each one is notified once per room. */
  invited: Set<string>
  cards: Map<string, DeckCard>
  /** Card key → member uuid → liked. */
  votes: Map<string, Map<string, boolean>>
  aiRanked: boolean
  result: RoomResult | null
  language: string
  round: number
  touchedAt: number
}

export class GroupRoomException extends Error {
  constructor(
    readonly code: string,
    message: string
  ) {
    super(message)
  }
}

const keyOf = (card: DeckCard) => `${card.mediaType}:${card.tmdbId}`

function shuffle<T>(items: T[]): T[] {
  const copy = [...items]
  for (let index = copy.length - 1; index > 0; index--) {
    const other = randomInt(index + 1)
    ;[copy[index], copy[other]] = [copy[other], copy[index]]
  }
  return copy
}

/**
 * Live group rooms, held in memory: a room only lives for one evening's pick, and the app
 * runs as a single process. Members swipe the same titles, each in their own order and
 * without seeing the others' answers, so nobody follows the crowd; the first title everyone
 * liked wins, else the most liked once everyone is through.
 *
 * Flow: everyone gathers in the lobby, the host opens the mood step, each member picks and
 * confirms a mood, and the vote deals itself once the last one is ready.
 *
 * Bound as a container singleton (see start/socket.ts): resolve it, never instantiate it.
 */
export default class GroupRoomService {
  private rooms = new Map<string, Room>()
  /** Member uuid → code of the room they're in: one room at a time. */
  private seats = new Map<string, string>()
  private sweeper: NodeJS.Timeout

  constructor(
    protected recommendations: RecommendationService,
    protected friendships: FriendshipService
  ) {
    this.sweeper = setInterval(() => this.sweep(), 60_000)
    this.sweeper.unref()
  }

  create(connection: Connection, mediaType: MediaType, locale?: string) {
    this.leave(connection.user.uuid)
    const code = this.newCode()
    const room: Room = {
      code,
      phase: 'lobby',
      mediaType,
      niche: false,
      hostUuid: connection.user.uuid,
      members: new Map(),
      invited: new Set(),
      cards: new Map(),
      votes: new Map(),
      aiRanked: false,
      result: null,
      language: tmdbLanguage(locale),
      round: 0,
      touchedAt: Date.now(),
    }
    this.rooms.set(code, room)
    this.seat(room, connection)
    this.broadcast(room)
    return code
  }

  join(connection: Connection, code: string) {
    const room = this.rooms.get(code)
    if (!room) throw new GroupRoomException('not_found', 'Ce groupe n’existe pas ou est terminé.')

    const uuid = connection.user.uuid
    const known = room.members.get(uuid)
    if (!known) {
      if (room.phase !== 'lobby') {
        throw new GroupRoomException('started', 'Le vote a déjà commencé dans ce groupe.')
      }
      if (room.members.size >= MAX_MEMBERS) {
        throw new GroupRoomException('full', `Ce groupe est complet (${MAX_MEMBERS} max).`)
      }
      this.leave(uuid)
    }

    this.seat(room, connection)
    this.broadcast(room)
    if (room.phase === 'voting') this.sendDeck(room, uuid)
  }

  /** Re-attaches a fresh socket to the room the user is still seated in, if any. */
  resume(connection: Connection) {
    const code = this.seats.get(connection.user.uuid)
    if (code) this.join(connection, code)
  }

  /**
   * Invites some of the member's friends: they get a push that opens the room. Only friends,
   * only while the room still accepts people, and never twice the same person.
   */
  async invite(uuid: string, friendIds: string[]) {
    const { room, member } = this.seated(uuid)
    if (room.phase !== 'lobby') {
      throw new GroupRoomException('started', 'Le groupe est lancé : plus d’invitations possibles.')
    }

    const friends = new Set(await this.friendships.friendUuids(member.user))
    const fresh = friendIds.filter(
      (id) => friends.has(id) && !room.members.has(id) && !room.invited.has(id)
    )
    const seats = MAX_MEMBERS - room.members.size
    const pendingLeft = MAX_PENDING_INVITES - room.invited.size
    const invitees = fresh.slice(0, Math.max(0, Math.min(pendingLeft, seats * 2)))
    if (invitees.length === 0) return

    for (const id of invitees) room.invited.add(id)
    room.touchedAt = Date.now()
    emitter.emit('groups:invited', {
      inviterName: displayName(member.user),
      code: room.code,
      mediaType: room.mediaType,
      inviteeUuids: invitees,
    })
    this.broadcast(room)
  }

  setMoods(uuid: string, moods: string[]) {
    const { room, member } = this.seated(uuid)
    if (room.phase !== 'moods') return
    member.moods = moods.filter(isMood).slice(0, MAX_MOODS)
    if (member.moods.length === 0) member.ready = false
    this.broadcast(room)
  }

  /** Confirms (or takes back) a member's mood; the last one ready deals the round. */
  async setReady(uuid: string, ready: boolean) {
    const { room, member } = this.seated(uuid)
    if (room.phase !== 'moods') return
    if (ready && member.moods.length === 0) {
      throw new GroupRoomException('no_mood', 'Choisis au moins une humeur.')
    }
    member.ready = ready
    room.touchedAt = Date.now()
    if (this.everyoneReady(room)) return this.deal(room)
    this.broadcast(room)
  }

  setMediaType(uuid: string, mediaType: MediaType) {
    const room = this.hosted(uuid)
    if (room.phase !== 'lobby') return
    room.mediaType = mediaType
    this.broadcast(room)
  }

  setNiche(uuid: string, niche: boolean) {
    const room = this.hosted(uuid)
    if (room.phase !== 'lobby') return
    room.niche = niche
    this.broadcast(room)
  }

  /** Host only: everyone is here, on to the moods. Nobody can join after this. */
  start(uuid: string) {
    const room = this.hosted(uuid)
    if (room.phase !== 'lobby') return
    if (room.members.size < MIN_MEMBERS) {
      throw new GroupRoomException('alone', 'Il faut être au moins deux pour voter ensemble.')
    }
    this.openMoods(room)
  }

  private openMoods(room: Room) {
    room.phase = 'moods'
    room.touchedAt = Date.now()
    for (const member of room.members.values()) member.ready = false
    this.broadcast(room)
  }

  private everyoneReady(room: Room) {
    return [...room.members.values()].every((member) => member.ready && member.moods.length > 0)
  }

  /** Deals the round's titles, picked for the whole group. */
  private async deal(room: Room) {
    const moods = this.groupMoods(room)
    room.phase = 'dealing'
    room.touchedAt = Date.now()
    this.broadcast(room)

    const round = room.round
    try {
      const deck = await this.recommendations.groupDeck({
        users: [...room.members.values()].map((member) => member.user),
        moods,
        mediaType: room.mediaType,
        language: room.language,
        niche: room.niche,
      })
      // The room may have been dropped or restarted while the AI was thinking.
      if (this.rooms.get(room.code) !== room || room.round !== round) return
      if (deck.cards.length === 0) {
        this.openMoods(room)
        this.notifyAll(room, {
          type: 'error',
          code: 'empty',
          message: 'Rien trouvé pour ces humeurs : essayez-en d’autres.',
        })
        return
      }

      room.cards = new Map(deck.cards.map((card) => [keyOf(card), card]))
      room.votes = new Map()
      room.aiRanked = deck.aiRanked
      room.result = null
      this.dealOrders(room)
      room.phase = 'voting'
      this.broadcast(room)
      for (const memberUuid of room.members.keys()) this.sendDeck(room, memberUuid)
    } catch (error) {
      logger.error({ err: error, code: room.code }, 'Group deck failed')
      if (this.rooms.get(room.code) !== room) return
      this.openMoods(room)
      this.notifyAll(room, {
        type: 'error',
        code: 'deal_failed',
        message: 'Impossible de préparer les titres, réessayez.',
      })
    }
  }

  vote(uuid: string, key: string, like: boolean) {
    const { room } = this.seated(uuid)
    if (room.phase !== 'voting' || !room.cards.has(key)) return

    const votes = room.votes.get(key) ?? new Map<string, boolean>()
    votes.set(uuid, like)
    room.votes.set(key, votes)
    room.touchedAt = Date.now()
    this.settle(room)
  }

  /** Host only: another round with the same members, starting from the moods again. */
  again(uuid: string) {
    const room = this.hosted(uuid)
    if (room.phase !== 'done') return
    room.round++
    room.cards = new Map()
    room.votes = new Map()
    room.result = null
    for (const member of room.members.values()) member.order = []
    this.openMoods(room)
  }

  leave(uuid: string) {
    const code = this.seats.get(uuid)
    const room = code ? this.rooms.get(code) : undefined
    this.seats.delete(uuid)
    if (!room) return

    const member = room.members.get(uuid)
    if (member?.dropTimer) clearTimeout(member.dropTimer)
    for (const connection of member?.connections ?? []) connection.send({ type: 'left' })
    room.members.delete(uuid)
    for (const votes of room.votes.values()) votes.delete(uuid)

    if (room.members.size === 0) {
      this.rooms.delete(room.code)
      return
    }
    if (room.hostUuid === uuid) {
      // The longest-standing member takes over.
      const [next] = [...room.members.values()].sort((a, b) => a.joinedAt - b.joinedAt)
      room.hostUuid = next.user.uuid
    }
    // Someone leaving can complete a unanimity, the round, or the moods.
    if (room.phase === 'moods' && room.members.size < MIN_MEMBERS) {
      room.phase = 'lobby'
      this.broadcast(room)
    } else if (room.phase === 'voting') this.settle(room)
    else if (room.phase === 'moods' && this.everyoneReady(room)) void this.deal(room)
    else this.broadcast(room)
  }

  /** A socket closed: the seat stays a little, in case it comes right back. */
  disconnect(connection: Connection) {
    const uuid = connection.user.uuid
    const code = this.seats.get(uuid)
    const room = code ? this.rooms.get(code) : undefined
    const member = room?.members.get(uuid)
    if (!room || !member) return

    member.connections.delete(connection)
    if (member.connections.size > 0) return

    member.dropTimer = setTimeout(() => this.leave(uuid), RECONNECT_GRACE_MS)
    member.dropTimer.unref()
    this.broadcast(room)
  }

  view(code: string): RoomView | null {
    const room = this.rooms.get(code)
    return room ? this.toView(room) : null
  }

  roomOf(uuid: string) {
    return this.seats.get(uuid) ?? null
  }

  shutdown() {
    clearInterval(this.sweeper)
    for (const room of this.rooms.values()) {
      for (const member of room.members.values()) {
        if (member.dropTimer) clearTimeout(member.dropTimer)
      }
    }
    this.rooms.clear()
    this.seats.clear()
  }

  private seat(room: Room, connection: Connection) {
    const uuid = connection.user.uuid
    let member = room.members.get(uuid)
    if (!member) {
      member = {
        user: connection.user,
        connections: new Set(),
        moods: [],
        ready: false,
        order: [],
        joinedAt: Date.now(),
        dropTimer: null,
      }
      room.members.set(uuid, member)
    }
    if (member.dropTimer) clearTimeout(member.dropTimer)
    member.dropTimer = null
    member.user = connection.user
    member.connections.add(connection)
    room.invited.delete(uuid)
    this.seats.set(uuid, room.code)
    room.touchedAt = Date.now()
  }

  /** The most picked moods across members, ties broken by who picked first. */
  private groupMoods(room: Room): Mood[] {
    const counts = new Map<Mood, number>()
    for (const member of room.members.values()) {
      for (const mood of member.moods) counts.set(mood, (counts.get(mood) ?? 0) + 1)
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, MAX_MOODS)
      .map(([mood]) => mood)
  }

  /**
   * Everyone gets the same titles in a different order: what comes first weighs on a vote,
   * and nobody should be swiping the exact sequence their neighbour is.
   */
  private dealOrders(room: Room) {
    const keys = [...room.cards.keys()]
    const taken = new Set<string>()
    for (const member of room.members.values()) {
      let order = shuffle(keys)
      for (let attempt = 0; attempt < 5 && taken.has(order.join()); attempt++) order = shuffle(keys)
      taken.add(order.join())
      member.order = order
    }
  }

  private sendDeck(room: Room, uuid: string) {
    const member = room.members.get(uuid)
    if (!member) return
    // A member who joined after the deal (only possible on resume) gets their own shuffle.
    if (member.order.length === 0) member.order = shuffle([...room.cards.keys()])
    const cards = member.order.map((key) => room.cards.get(key)!).filter(Boolean)
    const answered = member.order.filter((key) => room.votes.get(key)?.has(uuid))
    for (const connection of member.connections) connection.send({ type: 'deck', cards, answered })
  }

  /** Ends the round on a unanimous like, or once everyone answered every title. */
  private settle(room: Room) {
    const members = [...room.members.keys()]
    const unanimous = [...room.cards.keys()].find((key) => {
      const votes = room.votes.get(key)
      return members.every((uuid) => votes?.get(uuid) === true)
    })
    const everyoneDone = members.every((uuid) =>
      [...room.cards.keys()].every((key) => room.votes.get(key)?.has(uuid))
    )

    if (unanimous || everyoneDone) {
      room.phase = 'done'
      room.result = this.result(room, unanimous ?? null)
    }
    this.broadcast(room)
  }

  private result(room: Room, unanimousKey: string | null): RoomResult {
    const order = [...room.cards.keys()]
    const ranking = order
      .map((key, rank) => ({
        card: room.cards.get(key)!,
        likes: [...(room.votes.get(key)?.values() ?? [])].filter(Boolean).length,
        rank,
      }))
      .filter((entry) => entry.likes > 0)
      // Equal likes: the AI's (or the scoring's) order decides.
      .sort((a, b) => b.likes - a.likes || a.rank - b.rank)

    const winner = unanimousKey ? room.cards.get(unanimousKey)! : (ranking[0]?.card ?? null)
    return {
      winner,
      unanimous: unanimousKey !== null,
      ranking: ranking.slice(0, RANKING_SIZE).map(({ card, likes }) => ({ card, likes })),
    }
  }

  private toView(room: Room): RoomView {
    const members: MemberView[] = [...room.members.values()]
      .sort((a, b) => a.joinedAt - b.joinedAt)
      .map((member) => ({
        id: member.user.uuid,
        name: displayName(member.user),
        avatarUrl: member.user.avatar?.url ?? null,
        host: member.user.uuid === room.hostUuid,
        connected: member.connections.size > 0,
        moods: member.moods,
        ready: member.ready,
        answered: [...room.cards.keys()].filter((key) => room.votes.get(key)?.has(member.user.uuid))
          .length,
      }))

    return {
      code: room.code,
      phase: room.phase,
      mediaType: room.mediaType,
      niche: room.niche,
      moods: this.groupMoods(room),
      members,
      invited: [...room.invited],
      minMembers: MIN_MEMBERS,
      maxMembers: MAX_MEMBERS,
      total: room.cards.size,
      aiRanked: room.aiRanked,
      result: room.result,
    }
  }

  private broadcast(room: Room) {
    this.notifyAll(room, { type: 'state', room: this.toView(room) })
  }

  private notifyAll(room: Room, message: ServerMessage) {
    for (const member of room.members.values()) {
      for (const connection of member.connections) connection.send(message)
    }
  }

  private seated(uuid: string) {
    const code = this.seats.get(uuid)
    const room = code ? this.rooms.get(code) : undefined
    const member = room?.members.get(uuid)
    if (!room || !member) throw new GroupRoomException('no_room', 'Tu n’es dans aucun groupe.')
    return { room, member }
  }

  private hosted(uuid: string) {
    const { room } = this.seated(uuid)
    if (room.hostUuid !== uuid) {
      throw new GroupRoomException('not_host', 'Seul l’hôte du groupe peut faire ça.')
    }
    return room
  }

  private newCode() {
    for (;;) {
      const code = Array.from(
        { length: 6 },
        () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]
      ).join('')
      if (!this.rooms.has(code)) return code
    }
  }

  private sweep() {
    const now = Date.now()
    for (const room of this.rooms.values()) {
      if (now - room.touchedAt < IDLE_TTL_MS) continue
      for (const uuid of [...room.members.keys()]) this.leave(uuid)
      this.rooms.delete(room.code)
    }
  }
}
