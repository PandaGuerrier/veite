import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator } from 'react-native';

import { Button } from '@/components/ui/button';
import { AuthScreen } from '@/features/auth/components/auth-screen';
import { useAuth } from '@/features/auth/providers/auth-provider';

import { accountApi } from '../api/account-api';

const INVALID_LINK = 'Ce lien est invalide ou a expiré. Refais la demande depuis ton compte.';

export default function ConfirmEmailScreen() {
  const { token: emailToken, error: linkError } = useLocalSearchParams<{
    token?: string;
    error?: string;
  }>();
  const { token, updateUser } = useAuth();
  const [error, setError] = useState<string | null>(linkError || !emailToken ? INVALID_LINK : null);
  const [email, setEmail] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    // The token is single use: never send it twice (dev double effects, re-renders).
    if (!emailToken || !token || linkError || started.current) return;
    started.current = true;

    accountApi
      .verifyEmailChange(token, emailToken)
      .then(async ({ data }) => {
        await updateUser(data);
        setEmail(data.email);
      })
      .catch((e) => setError(e instanceof Error ? e.message : INVALID_LINK));
  }, [emailToken, token, linkError, updateUser]);

  if (error) {
    return (
      <AuthScreen title="Lien invalide" subtitle={error}>
        <Button title="Retour à mon compte" onPress={() => router.replace('/account')} />
      </AuthScreen>
    );
  }

  if (!email) {
    return (
      <AuthScreen title="Confirmation en cours…">
        <ActivityIndicator className="self-start" />
      </AuthScreen>
    );
  }

  return (
    <AuthScreen title="Adresse confirmée" subtitle={`Tu te connectes désormais avec ${email}.`}>
      <Button title="Retour à mon compte" onPress={() => router.replace('/account')} />
    </AuthScreen>
  );
}
