import { useState } from 'react';
import { View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { TextField } from '@/components/ui/text-field';
import { useAuth } from '@/features/auth/providers/auth-provider';

import { accountApi } from '../api/account-api';

export function EmailForm() {
  const { user, token } = useAuth();
  const [editing, setEditing] = useState(false);
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState<{ email: string; minutes: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (!token) return;
    setError(null);
    setLoading(true);
    try {
      setSent(await accountApi.requestEmailChange(token, { email: email.trim() }));
      setEditing(false);
      setEmail('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Une erreur est survenue.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card
      title="Adresse email"
      description="Elle sert à te connecter et à recevoir tes confirmations et factures.">
      <View className="gap-4">
        <View className="rounded-full bg-background-element px-5 py-3">
          <ThemedText numberOfLines={1}>{user?.email}</ThemedText>
        </View>

        {sent && !editing && (
          <ThemedText type="small" themeColor="textSecondary">
            Lien envoyé à <ThemedText type="smallBold">{sent.email}</ThemedText>. Ouvre-le depuis ce
            téléphone dans les {sent.minutes} minutes pour confirmer le changement.
          </ThemedText>
        )}

        {editing ? (
          <>
            <TextField
              label="Nouvelle adresse"
              value={email}
              onChangeText={setEmail}
              placeholder="toi@exemple.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="send"
              onSubmitEditing={submit}
              error={error}
              autoFocus
            />
            <View className="flex-row gap-3">
              <Button
                title="Annuler"
                variant="secondary"
                className="flex-1"
                onPress={() => {
                  setEditing(false);
                  setError(null);
                }}
              />
              <Button
                title="Envoyer le lien"
                className="flex-1"
                loading={loading}
                disabled={!email.trim()}
                onPress={submit}
              />
            </View>
          </>
        ) : (
          <Button title="Modifier l'adresse" variant="secondary" onPress={() => setEditing(true)} />
        )}
      </View>
    </Card>
  );
}
