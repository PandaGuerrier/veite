import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import { request } from "@/lib/api";
import { RequestTypes } from "@/lib/types/request-types";

// Shown as a banner even while the app is open: a quote is worth interrupting for.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

/**
 * This device's Expo push token, asking for permission once. Null when refused, or when the
 * app has no EAS project id yet (`eas init`): Expo can't issue a token without one.
 */
export async function devicePushToken(): Promise<string | null> {
  // Android 13 only prompts once a channel exists.
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "default",
      importance: Notifications.AndroidImportance.HIGH,
    });
  }

  const current = await Notifications.getPermissionsAsync();
  const { granted } = current.granted
    ? current
    : await Notifications.requestPermissionsAsync();
  if (!granted) return null;

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId;
  if (!projectId) {
    console.warn(
      "Push notifications disabled: no EAS projectId (run `eas init`).",
    );
    return null;
  }

  return (await Notifications.getExpoPushTokenAsync({ projectId })).data;
}

export const pushApi = {
  register: (token: string, pushToken: string) =>
    request<void>("/push-tokens", {
      method: RequestTypes.POST,
      body: { token: pushToken, platform: Platform.OS },
      token,
    }),

  unregister: (token: string, pushToken: string) =>
    request<void>("/push-tokens", {
      method: RequestTypes.DELETE,
      body: { token: pushToken },
      token,
    }),
};

/** Stops this device receiving the signed-out user's pushes. Never throws. */
export async function unregisterDevice(token: string): Promise<void> {
  try {
    const { granted } = await Notifications.getPermissionsAsync();
    if (!granted) return;
    const pushToken = await devicePushToken();
    if (pushToken) await pushApi.unregister(token, pushToken);
  } catch {
    // Signing out must work offline too.
  }
}
