import { API_URL } from '@/lib/api';

import type { DeckCard, MediaType } from '@/features/movies/api/movies-api';

export const GROUP_SOCKET_URL = `${API_URL.replace(/^http/, 'ws')}/api/v1/groups/socket`;

export type RoomPhase = 'lobby' | 'moods' | 'dealing' | 'voting' | 'done';

export type GroupMember = {
  id: string;
  name: string;
  avatarUrl: string | null;
  host: boolean;
  connected: boolean;
  moods: string[];
  ready: boolean;
  answered: number;
};

export type RoomResult = {
  winner: DeckCard | null;
  unanimous: boolean;
  ranking: { card: DeckCard; likes: number }[];
};

export type Room = {
  code: string;
  phase: RoomPhase;
  mediaType: MediaType;
  /** Lesser-known titles only, set by the host in the lobby. */
  niche: boolean;
  moods: string[];
  members: GroupMember[];
  invited: string[];
  /** Members needed to start: the API allows 1 in development, 2 otherwise. */
  minMembers: number;
  maxMembers: number;
  total: number;
  aiRanked: boolean;
  result: RoomResult | null;
};

export type ServerMessage =
  | { type: 'ready'; me: string }
  | { type: 'state'; room: Room }
  | { type: 'deck'; cards: DeckCard[]; answered: string[] }
  | { type: 'left' }
  | { type: 'error'; code: string; message: string };

export type ClientMessage =
  | { type: 'create'; mediaType: MediaType }
  | { type: 'join'; code: string }
  | { type: 'moods'; moods: string[] }
  | { type: 'invite'; friendIds: string[] }
  | { type: 'ready'; ready: boolean }
  | { type: 'media'; mediaType: MediaType }
  | { type: 'niche'; niche: boolean }
  | { type: 'vote'; key: string; like: boolean }
  | { type: 'start' | 'again' | 'leave' | 'ping' };

export const cardKey = (card: DeckCard) => `${card.mediaType}:${card.tmdbId}`;
