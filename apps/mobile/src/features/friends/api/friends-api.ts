import type { MediaType } from "@/features/movies/api/movies-api";
import { request } from "@/lib/api";
import { RequestTypes } from "@/lib/types/request-types";

export type FriendRef = {
  id: string;
  name: string;
  username?: string | null;
  avatarUrl: string | null;
};

export type FriendsOverview = {
  friends: (FriendRef & { friendshipId: string; since: string })[];
  incoming: (FriendRef & { friendshipId: string })[];
  outgoing: (FriendRef & { friendshipId: string })[];
  inbox: {
    id: string;
    tmdbId: number;
    mediaType: MediaType;
    title: string;
    posterPath: string | null;
    rating: number | null;
    message: string | null;
    seen: boolean;
    sender: FriendRef;
  }[];
  activity: {
    id: string;
    tmdbId: number;
    mediaType: MediaType;
    title: string;
    posterPath: string | null;
    rating: number | null;
    friend: FriendRef;
  }[];
  unseenShares: number;
};

export const friendsApi = {
  overview: (token: string) => request<{ data: FriendsOverview }>("/friends", { token }),

  request: (token: string, username: string) =>
    request<{ data: { status: "pending" | "accepted" } }>("/friends", {
      method: RequestTypes.POST,
      body: { username },
      token,
    }),

  accept: (token: string, friendshipId: string) =>
    request<void>(`/friends/${friendshipId}/accept`, {
      method: RequestTypes.POST,
      token,
    }),

  remove: (token: string, friendshipId: string) =>
    request<void>(`/friends/${friendshipId}`, {
      method: RequestTypes.DELETE,
      token,
    }),

  markSeen: (token: string) => request<void>("/shares/seen", { method: RequestTypes.POST, token }),

  share: (
    token: string,
    input: {
      tmdbId: number;
      mediaType: MediaType;
      recipients: string[];
      message?: string;
    },
  ) =>
    request<{ data: { sent: number } }>("/shares", {
      method: RequestTypes.POST,
      body: input,
      token,
    }),
};
