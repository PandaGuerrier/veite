import { useState } from 'react';
import { View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { TextField } from '@/components/ui/text-field';
import { useAuth } from '@/features/auth/providers/auth-provider';
import { normalizeUsername, USERNAME_PATTERN } from '@/features/auth/lib/username';

export function ProfileForm() {
  const { user, completeProfile } = useAuth();
  const [username, setUsername] = useState(user?.username ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);

  const value = normalizeUsername(username);
  const dirty = value !== (user?.username ?? '');

  async function submit() {
    setError(null);
    setSaved(false);
    setLoading(true);
    try {
      await completeProfile({ username: value });
      setSaved(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Une erreur est survenue.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card title="Profil" description="Tes amis te trouvent avec ton pseudo.">
      <View className="gap-4">
        <TextField
          label="Pseudo"
          value={username}
          onChangeText={(next) => {
            setUsername(next);
            setSaved(false);
          }}
          placeholder="@pseudo"
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="done"
          onSubmitEditing={submit}
        />
        {error && (
          <ThemedText type="small" themeColor="danger">
            {error}
          </ThemedText>
        )}
        {saved && !dirty && (
          <ThemedText type="small" themeColor="success">
            Profil enregistré.
          </ThemedText>
        )}
        <Button
          title="Enregistrer"
          loading={loading}
          disabled={!dirty || !USERNAME_PATTERN.test(value)}
          onPress={submit}
        />
      </View>
    </Card>
  );
}
