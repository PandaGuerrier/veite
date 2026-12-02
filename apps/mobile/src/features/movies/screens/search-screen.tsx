import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, View } from 'react-native';

import { SafeAreaView } from '@/components/safe-area-view';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { TextField } from '@/components/ui/text-field';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useAuth } from '@/features/auth/providers/auth-provider';
import { useTheme } from '@/hooks/use-theme';
import { errorMessage } from '@/lib/error-message';

import { moviesApi, type MediaType, type TitleSummary } from '../api/movies-api';
import { TitleTile } from '../components/title-tile';

type Filter = 'all' | MediaType;

export default function SearchScreen() {
  const { token } = useAuth();
  const theme = useTheme();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [results, setResults] = useState<TitleSummary[] | null>(null);
  const [trending, setTrending] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const search = useCallback(
    async (q: string, mediaType: Filter) => {
      if (!token) return;
      setError(null);
      try {
        const response = await moviesApi.search(token, {
          q,
          mediaType: mediaType === 'all' ? undefined : mediaType,
        });
        setResults(response.data);
        setTrending(response.meta.trending);
      } catch (e) {
        setError(errorMessage(e));
      }
    },
    [token]
  );

  // Debounced: TMDB is queried once typing pauses.
  useEffect(() => {
    const timer = setTimeout(() => search(query.trim(), filter), 350);
    return () => clearTimeout(timer);
  }, [query, filter, search]);

  return (
    <ThemedView className="flex-1">
      <SafeAreaView edges={['top']} className="flex-1">
        <FlatList
          data={results ?? []}
          keyExtractor={(item) => `${item.mediaType}:${item.tmdbId}`}
          numColumns={3}
          keyboardShouldPersistTaps="handled"
          columnWrapperClassName="gap-3"
          contentContainerClassName="gap-4 px-6 pt-4"
          contentContainerStyle={{ paddingBottom: BottomTabInset + Spacing.four }}
          ListHeaderComponent={
            <View className="gap-4">
              <ThemedText className="text-[32px] leading-[40px] font-semibold">Recherche</ThemedText>
              <TextField
                value={query}
                onChangeText={setQuery}
                placeholder="Un film, une série…"
                returnKeyType="search"
                autoCorrect={false}
              />
              <SegmentedControl
                options={[
                  { label: 'Tout', value: 'all' },
                  { label: 'Films', value: 'movie' },
                  { label: 'Séries', value: 'tv' },
                ]}
                value={filter}
                onChange={setFilter}
              />
              {trending && <ThemedText type="smallBold">Tendances de la semaine</ThemedText>}
            </View>
          }
          ListEmptyComponent={
            results === null ? (
              <ActivityIndicator color={theme.text} />
            ) : (
              <ThemedText type="small" themeColor="textSecondary">
                {error ?? `Aucun résultat pour « ${query} ».`}
              </ThemedText>
            )
          }
          renderItem={({ item, index }) => (
            <View className="flex-1" style={{ maxWidth: '33%' }} key={index}>
              <TitleTile {...item} />
            </View>
          )}
        />
      </SafeAreaView>
    </ThemedView>
  );
}
