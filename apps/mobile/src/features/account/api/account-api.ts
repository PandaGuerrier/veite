import { File } from "expo-file-system";

import type { User } from "@/features/auth/api/auth-api";
import { request } from "@/lib/api";
import { RequestTypes } from "@/lib/types/request-types";

export type AvatarFile = { uri: string; name: string; type: string };

export const accountApi = {
  deleteAccount: (token: string) =>
    request<void>("/account", {
      method: RequestTypes.DELETE,
      token,
    }),

  updateAvatar: (token: string, file: AvatarFile) => {
    const body = new FormData();
    // Expo's fetch only sends real Blob parts: a React Native { uri, name, type } object
    // fails with "Unsupported FormDataPart implementation". expo-file-system's File is a Blob.
    body.append("avatar", new File(file.uri), file.name);
    return request<{ data: User }>("/account/avatar", {
      method: RequestTypes.PUT,
      body,
      token,
    });
  },

  removeAvatar: (token: string) =>
    request<{ data: User }>("/account/avatar", {
      method: RequestTypes.DELETE,
      token,
    }),

  requestEmailChange: (token: string, input: { email: string }) =>
    request<{ email: string; minutes: number }>("/account/email", {
      method: RequestTypes.POST,
      body: input,
      token,
    }),

  verifyEmailChange: (token: string, emailToken: string) =>
    request<{ data: User }>("/account/email/verify", {
      method: RequestTypes.POST,
      body: { token: emailToken },
      token,
    }),
};
