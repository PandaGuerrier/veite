import { API_URL, request } from "@/lib/api";
import { RequestTypes } from "@/lib/types/request-types";

export type User = {
  id: string;
  fullName: string | null;
  username: string | null;
  email: string;
  firstName: string | null;
  lastName: string | null;
  companyName: string | null;
  avatarUrl: string | null;
  profileCompleted: boolean;
  /** The taste onboarding (eras, kinds of cinema, evaluation) is done. */
  tasteCompleted: boolean;
};

type Session = { data: { token: string; user: User } };

export const authApi = {
  googleRedirectUrl: `${API_URL}/api/v1/auth/google/redirect`,

  requestMagicLink: (input: { email: string }) =>
    request<{ email: string; minutes: number }>("/auth/magic-link", {
      method: RequestTypes.POST,
      body: input,
    }),

  // Development only: the API registers this route in development and nowhere else.
  devLogin: (email: string) =>
    request<Session>("/auth/dev-login", {
      method: RequestTypes.POST,
      body: { email },
    }),

  verifyMagicLink: (token: string) =>
    request<Session>("/auth/magic-link/verify", {
      method: RequestTypes.POST,
      body: { token },
    }),

  signInWithApple: (input: { identityToken: string; firstName?: string; lastName?: string }) =>
    request<Session>("/auth/apple", {
      method: RequestTypes.POST,
      body: input,
    }),

  me: (token: string) => request<{ data: User }>("/auth/me", { token }),

  completeProfile: (token: string, input: { username: string }) =>
    request<{ data: User }>("/auth/me", {
      method: RequestTypes.PUT,
      body: input,
      token,
    }),

  signOut: (token: string) => request<void>("/auth/session", { method: RequestTypes.DELETE, token }),
};
