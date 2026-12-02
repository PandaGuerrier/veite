import * as AppleAuthentication from 'expo-apple-authentication';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { createContext, use, useEffect, useRef, useState, type ReactNode } from 'react';

import { authApi, type User } from '@/features/auth/api/auth-api';
import { authStorage } from '@/features/auth/storage/auth-storage';
import { ApiError } from '@/lib/api';
import { unregisterDevice } from '@/lib/push';

type AuthState =
  | { status: 'loading'; user: null; token: null }
  | { status: 'guest'; user: null; token: null }
  | { status: 'authenticated'; user: User; token: string };

type AuthContextValue = AuthState & {
  requestMagicLink: typeof authApi.requestMagicLink;
  verifyMagicLink: (token: string) => Promise<User>;
  // Development only: the API registers /auth/dev-login in development and nowhere else.
  devLogin: (email: string) => Promise<User>;
  signInWithApple: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  completeProfile: (input: { username: string }) => Promise<void>;
  // For account endpoints outside this provider that answer with the updated user.
  updateUser: (user: User) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const guest = { status: 'guest', user: null, token: null } as const;

// Set in apps/mobile/.env.local to skip the sign-in screens while developing.
const DEV_LOGIN_EMAIL = __DEV__ ? process.env.EXPO_PUBLIC_DEV_LOGIN_EMAIL : undefined;

const GOOGLE_ERRORS: Record<string, string> = {
  access_denied: 'Connexion Google annulée.',
  state_mismatch: 'La connexion Google a expiré, réessaie.',
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    status: 'loading',
    user: null,
    token: null,
  });
  // Single-use tokens can reach us twice (auth browser result + deep link route on Android).
  const pendingVerifications = useRef(new Map<string, Promise<User>>());

  useEffect(() => {
    (async () => {
      const { token, user } = await authStorage.load();
      if (!token || !user) {
        if (DEV_LOGIN_EMAIL) {
          // Only at launch: signing out still shows the sign-in screens until the next reload.
          const signedIn = await authApi
            .devLogin(DEV_LOGIN_EMAIL)
            .then(startSession)
            .catch((error) => console.warn('Dev auto-login failed', error));
          if (signedIn) return;
        }
        return setState(guest);
      }

      // Trust the cached user right away so the app opens offline, then refresh it.
      setState({ status: 'authenticated', token, user });

      try {
        const { data } = await authApi.me(token);
        await authStorage.save(token, data);
        setState({ status: 'authenticated', token, user: data });
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          await authStorage.clear();
          setState(guest);
        }
      }
    })();
  }, []);

  async function startSession({ data }: { data: { token: string; user: User } }) {
    await authStorage.save(data.token, data.user);
    setState({ status: 'authenticated', token: data.token, user: data.user });
    return data.user;
  }

  function verifyMagicLink(magicToken: string) {
    let pending = pendingVerifications.current.get(magicToken);
    if (!pending) {
      pending = authApi.verifyMagicLink(magicToken).then(startSession);
      pendingVerifications.current.set(magicToken, pending);
    }
    return pending;
  }

  async function signInWithApple() {
    try {
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });

      console.log(credential);
      if (!credential.identityToken) throw new Error('Connexion Apple impossible.');

      await startSession(
        await authApi.signInWithApple({
          identityToken: credential.identityToken,
          firstName: credential.fullName?.givenName ?? undefined,
          lastName: credential.fullName?.familyName ?? undefined,
        }),
      );
    } catch (error) {
      if ((error as { code?: string }).code === 'ERR_REQUEST_CANCELED') return;
      throw error;
    }
  }

  async function signInWithGoogle() {
    const result = await WebBrowser.openAuthSessionAsync(authApi.googleRedirectUrl, Linking.createURL('auth/callback'));
    if (result.type !== 'success') return;

    const { token, error } = Linking.parse(result.url).queryParams ?? {};
    if (typeof token === 'string') {
      await verifyMagicLink(token);
      return;
    }
    throw new Error(GOOGLE_ERRORS[String(error)] ?? 'La connexion Google a échoué, réessaie.');
  }

  async function completeProfile(input: { username: string }) {
    if (state.status !== 'authenticated') return;
    const { data } = await authApi.completeProfile(state.token, input);
    await authStorage.save(state.token, data);
    setState({ status: 'authenticated', token: state.token, user: data });
  }

  async function updateUser(user: User) {
    if (state.status !== 'authenticated') return;
    await authStorage.save(state.token, user);
    setState({ status: 'authenticated', token: state.token, user });
  }

  async function signOut() {
    if (state.token) {
      // Before the token is revoked: the API needs it to know whose device this was.
      await unregisterDevice(state.token);
      await authApi.signOut(state.token).catch(() => {});
    }
    await authStorage.clear();
    setState(guest);
  }

  return (
    <AuthContext
      value={{
        ...state,
        requestMagicLink: authApi.requestMagicLink,
        verifyMagicLink,
        devLogin: (email: string) => authApi.devLogin(email).then(startSession),
        signInWithApple,
        signInWithGoogle,
        completeProfile,
        updateUser,
        signOut,
      }}>
      {children}
    </AuthContext>
  );
}

export function useAuth() {
  const context = use(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
