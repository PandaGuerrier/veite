import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { AuthScreen } from '@/features/auth/components/auth-screen';
import { SocialSignIn } from '@/features/auth/components/social-sign-in';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { useAuth } from '@/features/auth/providers/auth-provider';

export default function LoginScreen() {
  const { requestMagicLink } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit() {
    setError(null);
    setLoading(true);
    try {
      const result = await requestMagicLink({ email: email.trim() });
      router.push({
        pathname: '/check-email',
        params: { email: result.email, minutes: String(result.minutes) },
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Une erreur est survenue.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthScreen title="Connexion" subtitle="Connecte-toi ou crée ton compte en quelques secondes.">
      <View className="gap-4">
        <TextField
          label="Email"
          placeholder="toi@exemple.com"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
          returnKeyType="send"
          onSubmitEditing={submit}
        />
        {error && (
          <ThemedText type="small" themeColor="danger">
            {error}
          </ThemedText>
        )}
        <Button title="Recevoir un lien de connexion" loading={loading} disabled={!email.trim()} onPress={submit} />
      </View>

      <View className="flex-row items-center gap-4">
        <View className="h-px flex-1 bg-background-selected" />
        <ThemedText type="small" themeColor="textSecondary">
          ou
        </ThemedText>
        <View className="h-px flex-1 bg-background-selected" />
      </View>

      <SocialSignIn />
    </AuthScreen>
  );
}
