import type { User } from "@/features/auth/api/auth-api";
import type { MediaType, TitleSummary } from "@/features/movies/api/movies-api";
import { request } from "@/lib/api";
import { RequestTypes } from "@/lib/types/request-types";

export type Era = { key: string; emoji: string; label: string; from: number | null; to: number | null };
export type Taste = { key: string; emoji: string; label: string };
export type Platform = { key: string; name: string; logoPath: string | null };

export type TasteAnswers = {
  eras: string[];
  tastes: string[];
  /** Empty means every title, whatever the platform. */
  providers: string[];
  samples: { tmdbId: number; mediaType: MediaType; liked: boolean }[];
};

export const tasteApi = {
  /** The onboarding pickers: eras, kinds of cinema (and how many), streaming platforms. */
  options: (token: string) =>
    request<{ data: { maxTastes: number; eras: Era[]; tastes: Taste[]; providers: Platform[] } }>("/tastes", {
      token,
    }),

  /** Well-known titles crossing the picks, to say "I like this kind of film" or not. */
  samples: (token: string, input: { eras: string[]; tastes: string[] }) => {
    const query = new URLSearchParams({ eras: input.eras.join(","), tastes: input.tastes.join(",") });
    return request<{ data: TitleSummary[] }>(`/taste/samples?${query}`, { token });
  },

  /** Sends the user back through the onboarding (development button in the account). */
  restart: (token: string) => request<{ data: User }>("/taste", { method: RequestTypes.DELETE, token }),

  /** The platforms the user has; empty means every title. */
  providers: (token: string) =>
    request<{ data: { providers: string[] } }>("/taste/providers", { token }),

  updateProviders: (token: string, providers: string[]) =>
    request<{ data: { providers: string[] } }>("/taste/providers", {
      method: RequestTypes.PUT,
      body: { providers },
      token,
    }),

  /** Answers with the account, now `tasteCompleted`. Nothing is added to the library. */
  save: (token: string, input: TasteAnswers) =>
    request<{ data: User }>("/taste", { method: RequestTypes.PUT, body: input, token }),
};
