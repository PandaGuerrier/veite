import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { APP_VERSION, onOutdated } from '@/lib/api';

import { updateApi } from '../api/update-api';
import { compareVersions } from '../lib/compare-versions';

/** Where to update when the API doesn't name the store page: a search does the job. */
const FALLBACK_STORE_URL = Platform.select({
  ios: 'https://apps.apple.com/search?term=moviess',
  default: 'https://play.google.com/store/search?q=moviess&c=apps',
});

/**
 * The store page to update from when this build is too old, null otherwise. Checked at
 * launch, and again whenever the API turns a request away (426) while the app is open.
 */
export function useUpdateRequired() {
  const [storeUrl, setStoreUrl] = useState<string | null>(null);

  useEffect(() => {
    const check = (outdated: boolean) =>
      updateApi
        .config()
        .then(({ data }) => {
          const tooOld = data.minVersion !== null && compareVersions(APP_VERSION, data.minVersion) < 0;
          if (!tooOld && !outdated) return;
          const url = Platform.OS === 'ios' ? data.storeUrls.ios : data.storeUrls.android;
          setStoreUrl(url ?? FALLBACK_STORE_URL);
        })
        // Offline or API down: never lock the app out on a failed check.
        .catch(() => {
          if (outdated) setStoreUrl(FALLBACK_STORE_URL);
        });

    check(false);
    return onOutdated(() => check(true));
  }, []);

  return storeUrl;
}
