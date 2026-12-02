import * as Linking from "expo-linking";
import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import { useEffect } from "react";

import { useAuth } from "@/features/auth/providers/auth-provider";
import { devicePushToken, pushApi } from "@/lib/push";

// As the API sends them in the notification's data.
const TITLE_URL = /^moviess:\/\/title\/(movie|tv)\/(\d+)$/;
const FRIENDS_URL = "moviess://friends";
const GROUP_URL = /^moviess:\/\/group\/([A-Z0-9]{6})$/;

function open(response: Notifications.NotificationResponse | null) {
  const url = response?.notification.request.content.data?.url;
  if (typeof url !== "string") return;
  // A store page (new version announcement): straight to it, not into the app.
  if (url.startsWith("https://")) {
    Linking.openURL(url).catch(() => {});
    return;
  }
  const title = TITLE_URL.exec(url);
  if (title) {
    router.push({ pathname: "/title/[mediaType]/[id]", params: { mediaType: title[1], id: title[2] } });
  } else if (url === FRIENDS_URL) {
    router.push("/friends");
  } else {
    const group = GROUP_URL.exec(url);
    if (group) router.push({ pathname: "/group/[code]", params: { code: group[1] } });
  }
}

/** Registers this device for the signed-in user's pushes and opens what a tapped one points to. */
export function usePushNotifications() {
  const { token } = useAuth();

  useEffect(() => {
    if (!token) return;
    (async () => {
      const pushToken = await devicePushToken();
      if (pushToken) await pushApi.register(token, pushToken);
    })().catch((error) => console.warn("Push registration failed", error));
  }, [token]);

  useEffect(() => {
    // A tap that cold-started the app, then the ones while it runs.
    open(Notifications.getLastNotificationResponse());
    Notifications.clearLastNotificationResponse();

    const subscription =
      Notifications.addNotificationResponseReceivedListener(open);
    return () => subscription.remove();
  }, []);
}
