import { request } from "@/lib/api";

export type AppConfig = {
  /** Oldest version the API serves; null when every version is. */
  minVersion: string | null;
  storeUrls: { ios: string | null; android: string | null };
};

export const updateApi = {
  /** Public: read at launch, before sign-in. */
  config: () => request<{ data: AppConfig }>("/app-config"),
};
