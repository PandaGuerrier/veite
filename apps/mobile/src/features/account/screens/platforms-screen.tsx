import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/features/auth/providers/auth-provider';
import { tasteApi, type Platform } from '@/features/taste/api/taste-api';
import { useTheme } from '@/hooks/use-theme';
import { cn } from '@/lib/cn';
import { errorMessage } from '@/lib/error-message';
import { haptics } from '@/lib/haptics';
import { tmdbImage } from '@/lib/tmdb-image';

export default function PlatformsScreen() {
  const { token } = useAuth();
  const theme = useTheme();
  const [platforms, setPlatforms] = useState<Platform[] | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!token) return;
    Promise.all([tasteApi.options(token), tasteApi.providers(token)])
      .then(([options, mine]) => {
        setPlatforms(options.data.providers);
        setSelected(mine.data.providers);
      })
      .catch((e) => setError(errorMessage(e)));
  }, [token]);

  const toggle = (key: string) => {
    haptics.selection();
    setSelected((current) => (current.includes(key) ? current.filter((k) => k !== key) : [...current, key]));
  };

  async function save() {
    if (!token) return;
    setSaving(true);
    setError(null);
    try {
      await tasteApi.updateProviders(token, selected);
      haptics.success();
      router.back();
    } catch (e) {
      haptics.error();
      setError(errorMessage(e));
      setSaving(false);
    }
  }

  return (
    <ThemedView className="flex-1">
      <ScrollView contentContainerClassName="gap-6 p-6" contentContainerStyle={{ paddingBottom: Spacing.six }}>
        <View className="gap-2">
          <ThemedText className="text-[28px] leading-[34px] font-semibold">Mes plateformes</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {selected.length
              ? 'Le swipe ne te propose que ce qui est sur ces plateformes.'
              : 'Aucune cochée : on te propose tous les films et séries.'}
          </ThemedText>
        </View>

        {platforms ? (
          <View className="flex-row flex-wrap gap-2.5">
            {platforms.map((platform) => {
              const active = selected.includes(platform.key);
              return (
                <Pressable
                  key={platform.key}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: active }}
                  onPress={() => toggle(platform.key)}
                  className={cn(
                    'flex-row items-center gap-2 rounded-full border px-4 py-2.5 active:opacity-70',
                    active ? 'border-accent bg-accent' : 'border-background-selected bg-background-element',
                  )}>
                  {platform.logoPath && (
                    <Image
                      source={{ uri: tmdbImage(platform.logoPath, 'w92')! }}
                      contentFit="cover"
                      style={{ width: 24, height: 24, borderRadius: 999 }}
                    />
                  )}
                  <ThemedText type="smallBold" className={active ? 'text-white' : undefined}>
                    {platform.name}
                    {active ? ' ✓' : ''}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
        ) : (
          !error && <ActivityIndicator color={theme.text} />
        )}

        {error && (
          <ThemedText type="small" themeColor="danger">
            {error}
          </ThemedText>
        )}

        <Button title="Enregistrer" loading={saving} disabled={!platforms} onPress={save} />
      </ScrollView>
    </ThemedView>
  );
}
