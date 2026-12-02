import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, View } from 'react-native';

import { SafeAreaView } from '@/components/safe-area-view';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { TextField } from '@/components/ui/text-field';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useAuth } from '@/features/auth/providers/auth-provider';
import { useTheme } from '@/hooks/use-theme';
import { errorMessage } from '@/lib/error-message';

import { articlesApi, type Article } from '../api/articles-api';
import { ArticleRow } from '../components/article-row';
import { CategoryChips, type CategoryFilter } from '../components/category-chips';

export default function SearchScreen() {
  const { token } = useAuth();
  const theme = useTheme();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [results, setResults] = useState<Article[] | null>(null);
  const [page, setPage] = useState({ current: 1, last: 1 });
  const [error, setError] = useState<string | null>(null);

  const search = useCallback(
    async (q: string, filter: CategoryFilter, pageNumber: number) => {
      if (!token) return;
      setError(null);
      try {
        const response = await articlesApi.search(token, {
          q,
          category: filter === 'all' ? undefined : filter,
          page: pageNumber,
        });
        setResults((previous) => (pageNumber === 1 ? response.data : [...(previous ?? []), ...response.data]));
        setPage({ current: response.metadata.currentPage, last: response.metadata.lastPage });
      } catch (e) {
        setError(errorMessage(e));
      }
    },
    [token],
  );

  // Debounced: the search runs once typing pauses.
  useEffect(() => {
    const timer = setTimeout(() => search(query.trim(), category, 1), 350);
    return () => clearTimeout(timer);
  }, [query, category, search]);

  return (
    <ThemedView className="flex-1">
      <SafeAreaView edges={['top']} className="flex-1">
        <FlatList
          data={results ?? []}
          keyExtractor={(item) => item.id}
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="gap-3 px-6 pt-4"
          contentContainerStyle={{ paddingBottom: BottomTabInset + Spacing.four }}
          onEndReachedThreshold={0.5}
          onEndReached={() => {
            if (results && page.current < page.last) search(query.trim(), category, page.current + 1);
          }}
          ListHeaderComponent={
            <View className="gap-4 pb-1">
              <ThemedText className="text-[32px] leading-[40px] font-semibold">Recherche</ThemedText>
              <TextField
                value={query}
                onChangeText={setQuery}
                placeholder="Un framework, une CVE, un sujet…"
                returnKeyType="search"
                autoCorrect={false}
                autoCapitalize="none"
              />
              <CategoryChips value={category} onChange={setCategory} />
              {!query.trim() && <ThemedText type="smallBold">Derniers articles</ThemedText>}
            </View>
          }
          ListEmptyComponent={
            results === null ? (
              <ActivityIndicator color={theme.text} />
            ) : (
              <ThemedText type="small" themeColor="textSecondary">
                {error ?? (query.trim() ? `Aucun résultat pour « ${query.trim()} ».` : 'Aucun article pour le moment.')}
              </ThemedText>
            )
          }
          renderItem={({ item }) => <ArticleRow article={item} />}
        />
      </SafeAreaView>
    </ThemedView>
  );
}
