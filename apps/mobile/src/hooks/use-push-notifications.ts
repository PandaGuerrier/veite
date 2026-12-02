import * as Linking from "expo-linking";
import * as Notifications from "expo-notifications";
import { useEffect } from "react";

import { useAuth } from "@/features/auth/providers/auth-provider";
import { devicePushToken, pushApi } from "@/lib/push";

function open(response: Notifications.NotificationResponse | null) {
  const url = response?.notification.request.content.data?.url;
  if (typeof url !== "string") return;
  // A store page (new version announcement): straight to it, not into the app.
  if (url.startsWith("https://")) {
    Linking.openURL(url).catch(() => {});
    return;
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
