import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator } from 'react-native';

import { AuthScreen } from '@/features/auth/components/auth-screen';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/features/auth/providers/auth-provider';

const INVALID_LINK = 'Ce lien est invalide ou a expiré. Demande un nouveau lien.';

export default function AuthCallbackScreen() {
  const { token, error: linkError } = useLocalSearchParams<{ token?: string; error?: string }>();
  const { status, verifyMagicLink } = useAuth();
  const [error, setError] = useState<string | null>(linkError || !token ? INVALID_LINK : null);
  const started = useRef(false);

  useEffect(() => {
    // The token is single use: never send it twice (dev double effects, re-renders).
    if (!token || linkError || started.current) return;
    started.current = true;

    verifyMagicLink(token)
      .then((user) => router.replace(user.profileCompleted ? '/' : '/onboarding'))
      .catch((e) => setError(e instanceof Error ? e.message : INVALID_LINK));
  }, [token, linkError, verifyMagicLink]);

  if (!error) {
    return (
      <AuthScreen title="Connexion en cours…">
        <ActivityIndicator className="self-start" />
      </AuthScreen>
    );
  }

  return (
    <AuthScreen title="Lien invalide" subtitle={error}>
      <Button title="Continuer" onPress={() => router.replace(status === 'authenticated' ? '/' : '/welcome')} />
    </AuthScreen>
  );
}
