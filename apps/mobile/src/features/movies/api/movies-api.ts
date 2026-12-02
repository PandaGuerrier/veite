import type { File } from "expo-file-system";

import { request } from "@/lib/api";
import { RequestTypes } from "@/lib/types/request-types";

export type MediaType = "movie" | "tv";
export type LibraryStatus = "watched" | "watchlist";
export type SwipeDirection = "right" | "left" | "up";

export type TitleSummary = {
  tmdbId: number;
  mediaType: MediaType;
  title: string;
  originalTitle: string | null;
  overview: string;
  posterPath: string | null;
  backdropPath: string | null;
  releaseYear: number | null;
  genreIds: number[];
  voteAverage: number;
  voteCount: number;
};

export type DeckCard = TitleSummary & {
  pitch: string | null;
  match: number;
  /** Platforms streaming it: among the user's, or every known one if they declared none. */
  providers: { key: string; name: string; logoPath: string | null }[];
};

export type LetterboxdImportResult = {
  watched: number;
  rated: number;
  watchlist: number;
  unchanged: number;
  notFound: string[];
  leftOut: number;
};

export type LibraryEntry = {
  id: string;
  tmdbId: number;
  mediaType: MediaType;
  status: LibraryStatus;
  /** The user's lists it is filed in. */
  listIds: string[];
  rating: number | null;
  review: string | null;
  title: string;
  posterPath: string | null;
  releaseYear: number | null;
  watchedAt: string | null;
};

/** A folder the user made inside "Vus" or "À voir". */
export type LibraryList = {
  id: string;
  status: LibraryStatus;
  name: string;
  count: number;
};

export type TitleDetails = TitleSummary & {
  genres: { id: number; name: string }[];
  runtime: number | null;
  seasons: number | null;
  tagline: string | null;
  cast: {
    name: string;
    character: string | null;
    profilePath: string | null;
  }[];
  directors: string[];
  /** A YouTube video, picked by the API (trailer first, user's language first). */
  trailer: { key: string; name: string } | null;
  entry: LibraryEntry | null;
};

export type Mood = { key: string; emoji: string; label: string };

export type SimilarTitles = {
  /** The other films of the same saga, in order; null outside a saga. */
  saga: {
    id: number;
    name: string;
    titles: (TitleSummary & { watched: boolean })[];
  } | null;
  /** Same kind of story, minus what was already seen or swiped. */
  alike: TitleSummary[];
};

export type SimilarGroup = SimilarTitles & {
  source: {
    tmdbId: number;
    mediaType: MediaType;
    title: string;
    posterPath: string | null;
  };
};

export const moviesApi = {
  /** Public trending poster paths, for the screens shown before sign-in. */
  showcase: () => request<{ data: string[] }>("/showcase"),

  moods: (token: string) => request<{ data: Mood[] }>("/moods", { token }),

  deck: (token: string, input: { moods: string[]; mediaType: MediaType; skip: string[]; niche?: boolean }) => {
    const query = new URLSearchParams({
      moods: input.moods.join(","),
      mediaType: input.mediaType,
      skip: input.skip.join(","),
      ...(input.niche && { niche: "true" }),
    });
    return request<{ data: { cards: DeckCard[]; aiRanked: boolean } }>(`/deck?${query}`, { token });
  },

  swipe: (
    token: string,
    input: {
      tmdbId: number;
      mediaType: MediaType;
      direction: SwipeDirection;
      moods: string[];
    },
  ) => request<void>("/swipes", { method: RequestTypes.POST, body: input, token }),

  resetSwipes: (token: string) => request<void>("/swipes", { method: RequestTypes.DELETE, token }),

  search: (token: string, input: { q: string; mediaType?: MediaType; page?: number }) => {
    const query = new URLSearchParams({
      q: input.q,
      page: String(input.page ?? 1),
    });
    if (input.mediaType) query.set("mediaType", input.mediaType);
    return request<{
      data: TitleSummary[];
      meta: { page: number; totalPages: number; trending: boolean };
    }>(`/search?${query}`, { token });
  },

  title: (token: string, mediaType: MediaType, id: number) =>
    request<{ data: TitleDetails }>(`/titles/${mediaType}/${id}`, { token }),

  similarTo: (token: string, mediaType: MediaType, id: number) =>
    request<{ data: SimilarTitles }>(`/titles/${mediaType}/${id}/similar`, {
      token,
    }),

  /** "Because you watched…" groups, from the best rated watched titles. */
  similar: (token: string) => request<{ data: SimilarGroup[] }>("/similar", { token }),

  library: (token: string, input: { status: LibraryStatus; listId?: string; page?: number }) => {
    const query = new URLSearchParams({ status: input.status, page: String(input.page ?? 1) });
    if (input.listId) query.set("listId", input.listId);
    return request<{
      data: LibraryEntry[];
      metadata: { currentPage: number; lastPage: number; total: number };
    }>(`/library?${query}`, { token });
  },

  save: (
    token: string,
    mediaType: MediaType,
    id: number,
    input: {
      status: LibraryStatus;
      rating?: number | null;
      review?: string | null;
    },
  ) =>
    request<{ data: LibraryEntry }>(`/library/${mediaType}/${id}`, {
      method: RequestTypes.PUT,
      body: input,
      token,
    }),

  remove: (token: string, mediaType: MediaType, id: number) =>
    request<void>(`/library/${mediaType}/${id}`, {
      method: RequestTypes.DELETE,
      token,
    }),

  importLetterboxdProfile: (token: string, username: string) =>
    request<{ data: LetterboxdImportResult }>("/imports/letterboxd/profile", {
      method: RequestTypes.POST,
      body: { username },
      token,
    }),

  importLetterboxd: (token: string, file: File) => {
    const body = new FormData();
    body.append("file", file, file.name);
    return request<{ data: LetterboxdImportResult }>("/imports/letterboxd", {
      method: RequestTypes.POST,
      body,
      token,
    });
  },

  lists: (token: string, status: LibraryStatus) =>
    request<{ data: LibraryList[] }>(`/lists?status=${status}`, { token }),

  createList: (token: string, input: { status: LibraryStatus; name: string }) =>
    request<{ data: LibraryList }>("/lists", {
      method: RequestTypes.POST,
      body: input,
      token,
    }),

  renameList: (token: string, id: string, name: string) =>
    request<{ data: LibraryList }>(`/lists/${id}`, {
      method: RequestTypes.PATCH,
      body: { name },
      token,
    }),

  deleteList: (token: string, id: string) =>
    request<void>(`/lists/${id}`, { method: RequestTypes.DELETE, token }),

  /** Sets every list a title of the library sits in; [] takes it out of all of them. */
  fileInLists: (token: string, mediaType: MediaType, id: number, listIds: string[]) =>
    request<{ data: LibraryEntry }>(`/library/${mediaType}/${id}/lists`, {
      method: RequestTypes.PUT,
      body: { listIds },
      token,
    }),
};
