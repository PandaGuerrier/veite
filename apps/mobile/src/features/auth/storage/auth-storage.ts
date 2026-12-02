import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import type { User } from '@/features/auth/api/auth-api';

const TOKEN_KEY = 'auth.token';
const USER_KEY = 'auth.user';

// SecureStore has no web implementation.
const store = {
  get: (key: string) =>
    Platform.OS === 'web'
      ? Promise.resolve(globalThis.localStorage?.getItem(key) ?? null)
      : SecureStore.getItemAsync(key),
  set: (key: string, value: string) =>
    Platform.OS === 'web'
      ? Promise.resolve(globalThis.localStorage?.setItem(key, value))
      : SecureStore.setItemAsync(key, value),
  remove: (key: string) =>
    Platform.OS === 'web'
      ? Promise.resolve(globalThis.localStorage?.removeItem(key))
      : SecureStore.deleteItemAsync(key),
};

export const authStorage = {
  async load(): Promise<{ token: string | null; user: User | null }> {
    const [token, user] = await Promise.all([store.get(TOKEN_KEY), store.get(USER_KEY)]);
    return { token, user: user ? (JSON.parse(user) as User) : null };
  },

  async save(token: string, user: User) {
    await Promise.all([store.set(TOKEN_KEY, token), store.set(USER_KEY, JSON.stringify(user))]);
  },

  async clear() {
    await Promise.all([store.remove(TOKEN_KEY), store.remove(USER_KEY)]);
  },
};
