import * as Updates from 'expo-updates';
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

/** Back after this long in the background: worth checking for a new JS bundle. */
const RESUME_CHECK_AFTER_MS = 60_000;

/**
 * Over-the-air updates (EAS Update). The launch check is built in (app.json
 * `checkAutomatically: ON_LOAD`) and applies on the next cold start; this also checks when
 * the app comes back from the background, and applies right away, like a quick restart.
 */
export function useOtaUpdates() {
  const backgroundedAt = useRef<number | null>(null);

  useEffect(() => {
    // Off in development and in Expo Go: the bundle comes from Metro.
    if (!Updates.isEnabled) return;

    const subscription = AppState.addEventListener('change', async (state) => {
      if (state === 'background') {
        backgroundedAt.current = Date.now();
        return;
      }
      if (state !== 'active' || backgroundedAt.current === null) return;
      const away = Date.now() - backgroundedAt.current;
      backgroundedAt.current = null;
      if (away < RESUME_CHECK_AFTER_MS) return;

      try {
        const { isAvailable } = await Updates.checkForUpdateAsync();
        if (!isAvailable) return;
        const { isNew } = await Updates.fetchUpdateAsync();
        if (isNew) await Updates.reloadAsync();
      } catch {
        // Offline or EAS unreachable: the next launch tries again.
      }
    });
    return () => subscription.remove();
  }, []);
}
