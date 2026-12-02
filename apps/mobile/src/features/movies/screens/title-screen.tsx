import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SheetGrabber } from '@/components/ui/sheet-grabber';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/features/auth/providers/auth-provider';
import { useTheme } from '@/hooks/use-theme';
import { errorMessage } from '@/lib/error-message';
import { haptics } from '@/lib/haptics';

import {
  moviesApi,
  type LibraryStatus,
  type MediaType,
  type SimilarTitles,
  type TitleDetails,
} from '../api/movies-api';
import { RatingStars } from '../components/rating-stars';
import { TitleOverview } from '../components/title-overview';
import { TitleRow } from '../components/title-row';

export default function TitleScreen() {
  const params = useLocalSearchParams<{ mediaType: MediaType; id: string }>();
  const mediaType = params.mediaType === 'tv' ? 'tv' : 'movie';
  const id = Number(params.id);
  const { token } = useAuth();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [title, setTitle] = useState<TitleDetails | null>(null);
  const [similar, setSimilar] = useState<SimilarTitles | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const { data } = await moviesApi.title(token, mediaType, id);
      setTitle(data);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [token, mediaType, id]);

  // Also on the way back from the lists sheet, which files the title on its own.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  // Slower (several TMDB calls): loaded apart so the page shows without waiting for it.
  useEffect(() => {
    if (!token) return;
    moviesApi
      .similarTo(token, mediaType, id)
      .then(({ data }) => setSimilar(data))
      .catch(() => setSimilar(null));
  }, [token, mediaType, id]);

  const save = async (status: LibraryStatus, rating?: number) => {
    if (!token || !title) return;
    setSaving(true);
    try {
      const { data } = await moviesApi.save(token, mediaType, id, {
        status,
        ...(rating ? { rating } : {}),
      });
      setTitle({ ...title, entry: data });
    } catch (e) {
      haptics.error();
      Alert.alert(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!token || !title) return;
    await moviesApi.remove(token, mediaType, id).catch(() => {});
    setTitle({ ...title, entry: null });
  };

  // Friends in the app, or a link to the title's page on the website (see share-screen).
  const share = () => {
    haptics.light();
    router.push({
      pathname: '/share/[mediaType]/[id]',
      params: { mediaType, id: String(id), name: title?.title },
    });
  };

  const openLists = () => {
    if (!title?.entry) return;
    haptics.light();
    router.push({
      pathname: '/lists/[mediaType]/[id]',
      params: {
        mediaType,
        id: String(id),
        status: title.entry.status,
        listIds: title.entry.listIds.join(','),
        name: title.title,
      },
    });
  };

  if (!title) {
    return (
      <ThemedView className="flex-1 items-center justify-center p-6">
        {error ? (
          <ThemedText type="small" themeColor="textSecondary">
            {error}
          </ThemedText>
        ) : (
          <ActivityIndicator color={theme.text} />
        )}
      </ThemedView>
    );
  }

  const entry = title.entry;

  return (
    <ThemedView className="flex-1">
      <ScrollView contentContainerClassName="gap-6 p-6" contentContainerStyle={{ paddingBottom: Spacing.six + 72 }}>
        <TitleOverview title={title} />

        <Card>
          <View className="flex-row gap-2">
            <Button
              className="flex-1"
              title="Je l'ai vu"
              variant={entry?.status === 'watched' ? 'primary' : 'outline'}
              loading={saving}
              onPress={() => save('watched')}
            />
            <Button
              className="flex-1"
              title="À voir"
              variant={entry?.status === 'watchlist' ? 'primary' : 'outline'}
              loading={saving}
              onPress={() => save('watchlist')}
            />
          </View>
          <View className="gap-2">
            <ThemedText type="smallBold">Ta note</ThemedText>
            <RatingStars
              value={entry?.status === 'watched' ? entry.rating : null}
              onChange={(rating) => save('watched', rating)}
            />
          </View>
          {entry && <Button title="Retirer de ma liste" variant="ghost" size="sm" onPress={remove} />}
        </Card>

        {title.cast.length > 0 && (
          <View className="gap-2">
            <ThemedText type="smallBold">Casting</ThemedText>
            {title.cast.slice(0, 6).map((member) => (
              <ThemedText key={`${member.name}-${member.character}`} type="small">
                {member.name}
                {member.character ? (
                  <ThemedText type="small" themeColor="textSecondary">
                    {'  '}
                    {member.character}
                  </ThemedText>
                ) : null}
              </ThemedText>
            ))}
          </View>
        )}

        {similar?.saga && (
          <View className="-mx-6">
            <TitleRow
              heading={similar.saga.name}
              subtitle={`${similar.saga.titles.filter((t) => t.watched).length}/${similar.saga.titles.length} vus`}
              titles={similar.saga.titles}
            />
          </View>
        )}
        {similar && similar.alike.length > 0 && (
          <View className="-mx-6">
            <TitleRow heading="Dans la même veine" subtitle="Même genre, même type d'histoire" titles={similar.alike} />
          </View>
        )}

        <ThemedText type="small" themeColor="textSecondary">
          Moviess ne diffuse aucun film : retrouve-le chez ton service ou au cinéma. Données fournies par TMDB.
        </ThemedText>
      </ScrollView>
      {/* Over the page, so the film's backdrop starts right at the top of the sheet. */}
      <View pointerEvents="none" className="absolute inset-x-0 top-0">
        <SheetGrabber />
      </View>
      {/* Floating over the page, wherever it's scrolled to: lists (once in the library), then Share. */}
      <View
        className="absolute right-5 flex-row gap-3"
        style={{ bottom: Math.max(insets.bottom, Spacing.four) }}>
        {entry && (
          <FloatingButton
            label="Ranger dans mes listes"
            icon={{ ios: 'folder', android: 'folder', web: 'folder' }}
            onPress={openLists}
          />
        )}
        <FloatingButton
          label="Partager"
          icon={{ ios: 'square.and.arrow.up', android: 'share', web: 'share' }}
          onPress={share}
        />
      </View>
    </ThemedView>
  );
}

// Checked once: the native API doesn't change while the app runs.
const LIQUID_GLASS = isLiquidGlassAvailable();

/** A round glass button floating over the page: Liquid Glass on iOS 26, frosted elsewhere. */
function FloatingButton({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon: React.ComponentProps<typeof SymbolView>['name'];
  onPress: () => void;
}) {
  const theme = useTheme();
  const glyph = <SymbolView name={icon} size={22} weight="semibold" tintColor={theme.text} />;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="active:opacity-80 rounded-full"
      style={{
        shadowColor: '#000',
        shadowOpacity: 0.3,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
      }}>
      {LIQUID_GLASS ? (
        <GlassView
          isInteractive
          // GlassView takes no className (not wired to NativeWind): plain style only.
          style={{ width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          {glyph}
        </GlassView>
      ) : (
        <View
          className="size-14 items-center justify-center rounded-full border border-background-selected"
          style={{ backgroundColor: theme.backgroundElement }}>
          {glyph}
        </View>
      )}
    </Pressable>
  );
}
