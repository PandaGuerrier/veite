import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, View } from 'react-native';

import { SafeAreaView } from '@/components/safe-area-view';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useAuth } from '@/features/auth/providers/auth-provider';
import { LetterboxdImport } from '@/features/movies/components/letterboxd-import';
import { tasteApi } from '@/features/taste/api/taste-api';
import { haptics } from '@/lib/haptics';

import { accountApi } from '../api/account-api';
import { AvatarEditor } from '../components/avatar-editor';
import { EmailForm } from '../components/email-form';
import { ProfileForm } from '../components/profile-form';

export default function AccountScreen() {
  const { user, token, signOut, updateUser } = useAuth();
  const [deleting, setDeleting] = useState(false);

  function confirmDelete() {
    haptics.warning();
    Alert.alert(
      'Supprimer mon compte',
      'Ton compte, tes films vus, tes notes et tes amis seront définitivement supprimés.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              await accountApi.deleteAccount(token!);
              await signOut();
            } catch (e) {
              setDeleting(false);
              haptics.error();
              Alert.alert('Erreur', e instanceof Error ? e.message : 'Une erreur est survenue.');
            }
          },
        },
      ],
    );
  }

  return (
    <ThemedView className="flex-1">
      <SafeAreaView edges={['top']} className="flex-1">
        <ScrollView
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          contentContainerClassName="gap-6 px-6 pt-4"
          contentContainerStyle={{ paddingBottom: BottomTabInset + Spacing.four }}>
          <ThemedText className="text-[32px] leading-[40px] font-semibold">Mon compte</ThemedText>

          <View className="items-center gap-1">
            <AvatarEditor />
            <ThemedText className="text-[20px] leading-[28px] font-semibold">
              {user?.fullName ?? user?.email}
            </ThemedText>
            {user?.companyName && (
              <ThemedText type="small" themeColor="textSecondary">
                {user.companyName}
              </ThemedText>
            )}
          </View>

          <ProfileForm />
          <EmailForm />

          <Card title="Mes plateformes" description="Le swipe ne propose que ce qui est dessus. Aucune : tout est proposé.">
            <Button title="Modifier mes plateformes" variant="secondary" onPress={() => router.push('/platforms')} />
          </Card>

          <LetterboxdImport />

          {__DEV__ && (
            <Button
              title="Refaire l'onboarding (dev)"
              variant="outline"
              onPress={async () => {
                const { data } = await tasteApi.restart(token!);
                // The route guard sees `tasteCompleted: false` and opens the onboarding.
                await updateUser(data);
              }}
            />
          )}
          {__DEV__ && (
            <Button
              title="Voir l'écran de mise à jour (dev)"
              variant="outline"
              onPress={() => router.push('/update-preview')}
            />
          )}
          <Button title="Se déconnecter" variant="outline" onPress={signOut} />
          <Button title="Supprimer mon compte" variant="ghost" loading={deleting} onPress={confirmDelete} />
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}
