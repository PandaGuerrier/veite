import * as WebBrowser from 'expo-web-browser';

import { haptics } from '@/lib/haptics';

/** Opens the article at its source, in the in-app browser so the deck is one swipe back. */
export function openArticle(url: string) {
  haptics.light();
  WebBrowser.openBrowserAsync(url).catch((error) => console.warn('Article not opened', error));
}
