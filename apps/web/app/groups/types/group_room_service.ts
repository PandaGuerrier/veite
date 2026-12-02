import type { MediaType } from '#movies/enums/media_type'
import type { DeckCard } from '#movies/types/recommendation_service'
import type User from '#users/models/user'

/** lobby: waiting for everyone · moods: each picks a mood · dealing: the AI picks · voting · done */
export type RoomPhase = 'lobby' | 'moods' | 'dealing' | 'voting' | 'done'

/** What every member sees of the others: never which titles they liked, only how far along they are. */
export interface MemberView {
  id: string
  name: string
  avatarUrl: string | null
  host: boolean
  connected: boolean
  moods: string[]
  /** Picked their mood and confirmed it. */
  ready: boolean
  /** Titles answered this round. */
  answered: number
}

export interface RoomResult {
  /** Null when nobody liked anything. */
  winner: DeckCard | null
  /** True when everyone liked the winner (the round stopped right there). */
  unanimous: boolean
  /** Best titles with their likes, revealed only once the round is over. */
  ranking: { card: DeckCard; likes: number }[]
}

export interface RoomView {
  code: string
  phase: RoomPhase
  mediaType: MediaType
  /** Lesser-known titles only. */
  niche: boolean
  /** The moods the deck is dealt for: the most picked across members, 3 at most. */
  moods: string[]
  members: MemberView[]
  /** Friends invited from the app who haven't joined yet. */
  invited: string[]
  /** Members needed to start: 1 in development, 2 otherwise. */
  minMembers: number
  maxMembers: number
  total: number
  aiRanked: boolean
  result: RoomResult | null
}

export type ServerMessage =
  | { type: 'ready'; me: string }
  | { type: 'state'; room: RoomView }
  /** This member's own order of the round's titles, and the ones they already answered. */
  | { type: 'deck'; cards: DeckCard[]; answered: string[] }
  | { type: 'left' }
  | { type: 'error'; code: string; message: string }

/** One open socket of a member; a member may have several (phone + web). */
export interface Connection {
  user: User
  /** The app's language ("fr"), for the titles' TMDB language. */
  locale?: string
  send(message: ServerMessage): void
}
