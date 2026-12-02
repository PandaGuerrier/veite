import Constants from "expo-constants";
import { Platform } from "react-native";
import { RequestTypes } from "@/lib/types/request-types";

// The Android emulator reaches the host machine through 10.0.2.2, not localhost.
export const API_URL =
  process.env.EXPO_PUBLIC_API_URL ??
  (Platform.OS === "android"
    ? "http://10.0.2.2:3333"
    : "http://localhost:3333");

const locale = Intl.DateTimeFormat().resolvedOptions().locale.split("-")[0];

/** This build's version (app.json `version`): the API turns away the ones it no longer serves. */
export const APP_VERSION = Constants.expoConfig?.version ?? "0.0.0";

const outdatedListeners = new Set<() => void>();

/** Called when the API answers 426: this build is too old, the app must block itself. */
export function onOutdated(listener: () => void) {
  outdatedListeners.add(listener);
  return () => {
    outdatedListeners.delete(listener);
  };
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

type RequestOptions = {
  method?: RequestTypes;
  body?: unknown;
  token?: string | null;
};

export async function request<T>(
  path: string,
  { method = RequestTypes.GET, body, token }: RequestOptions = {},
) {
  // Uploads: fetch sets the multipart Content-Type itself, boundary included.
  const isForm = body instanceof FormData;
  const response = await fetch(`${API_URL}/api/v1${path}`, {
    method,
    headers: {
      Accept: "application/json",
      ...(isForm ? {} : { "Content-Type": "application/json" }),
      "X-User-Language": locale,
      "X-App-Version": APP_VERSION,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
  });

  if (response.status === 204) return undefined as T;

  const payload = await response.json().catch(() => null);

  if (response.status === 426) outdatedListeners.forEach((listener) => listener());

  if (!response.ok) {
    // VineJS errors come as { errors: [{ message }] }, everything else as { message }.
    const message =
      payload?.errors?.[0]?.message ??
      payload?.message ??
      "Une erreur est survenue.";
    throw new ApiError(message, response.status);
  }

  return payload as T;
}
