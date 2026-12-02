import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { AuthScreen } from '@/features/auth/components/auth-screen';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/features/auth/providers/auth-provider';

export default function CheckEmailScreen() {
  const { email, minutes } = useLocalSearchParams<{
    email: string;
    minutes: string;
  }>();
  const { requestMagicLink, devLogin } = useAuth();
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function resend() {
    setLoading(true);
    try {
      await requestMagicLink({ email });
      setMessage('Nouveau lien envoyé.');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Une erreur est survenue.');
    } finally {
      setLoading(false);
    }
  }

  async function signInDirectly() {
    setLoading(true);
    try {
      const user = await devLogin(email);
      router.replace(user.profileCompleted ? '/' : '/onboarding');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Une erreur est survenue.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthScreen
      title="Vérifie tes emails"
      subtitle={`On a envoyé un lien à ${email}. Ouvre-le depuis ce téléphone : il expire dans ${minutes} minutes.`}>
      {message && <ThemedText type="small">{message}</ThemedText>}
      {__DEV__ && <Button title="Connexion directe (mode dev)" loading={loading} onPress={signInDirectly} />}
      <Button title="Renvoyer le lien" variant="secondary" loading={loading} onPress={resend} />
      <Button title="Changer d'adresse" variant="secondary" onPress={() => router.back()} />
    </AuthScreen>
  );
}
