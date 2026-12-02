import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import type { User } from '@/features/auth/api/auth-api';
import { useAuth } from '@/features/auth/providers/auth-provider';
import { photoUrl } from '@/lib/photo-url';
import { useTheme } from '@/hooks/use-theme';

import { accountApi } from '../api/account-api';
import { initials } from '../utils/initials';
import { pickAvatar } from '../utils/pick-avatar';

const SIZE = 96;

export function AvatarEditor() {
  const { user, token, updateUser } = useAuth();
  const theme = useTheme();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user || !token) return null;

  async function run(action: () => Promise<{ data: User } | null>) {
    setError(null);
    setBusy(true);
    try {
      const result = await action();
      if (result?.data) await updateUser(result.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Une erreur est survenue.');
    } finally {
      setBusy(false);
    }
  }

  async function upload(source: 'library' | 'camera') {
    await run(async () => {
      const file = await pickAvatar(source);
      return file ? accountApi.updateAvatar(token!, file) : null;
    });
  }

  function openMenu() {
    Alert.alert('Photo de profil', undefined, [
      { text: 'Choisir une photo', onPress: () => upload('library') },
      { text: 'Prendre une photo', onPress: () => upload('camera') },
      ...(user!.avatarUrl
        ? [
            {
              text: 'Retirer la photo',
              style: 'destructive' as const,
              onPress: () => run(() => accountApi.removeAvatar(token!)),
            },
          ]
        : []),
      { text: 'Annuler', style: 'cancel' },
    ]);
  }

  return (
    <View className="items-center gap-3">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Modifier la photo de profil"
        disabled={busy}
        onPress={openMenu}
        className="active:opacity-70">
        <View
          className="items-center justify-center overflow-hidden rounded-full bg-background-element"
          style={{ width: SIZE, height: SIZE }}>
          {user.avatarUrl ? (
            <Image
              source={{ uri: photoUrl(user.avatarUrl) }}
              style={{ width: SIZE, height: SIZE }}
              contentFit="cover"
              transition={150}
            />
          ) : (
            <ThemedText className="text-[32px] leading-[40px] font-semibold">
              {initials(user)}
            </ThemedText>
          )}
          {busy && (
            <View className="absolute inset-0 items-center justify-center bg-black/40">
              <ActivityIndicator color="#ffffff" />
            </View>
          )}
        </View>
        <View className="absolute right-0 bottom-0 h-8 w-8 items-center justify-center rounded-full border-2 border-background bg-text">
          <SymbolView
            name={{ ios: 'camera.fill', android: 'photo_camera', web: 'photo_camera' }}
            size={14}
            tintColor={theme.background}
          />
        </View>
      </Pressable>
      {error && (
        <ThemedText type="small" themeColor="danger" className="text-center">
          {error}
        </ThemedText>
      )}
    </View>
  );
}
