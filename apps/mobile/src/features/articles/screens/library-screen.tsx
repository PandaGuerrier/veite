import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, RefreshControl, View } from 'react-native';

import { SafeAreaView } from '@/components/safe-area-view';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useAuth } from '@/features/auth/providers/auth-provider';
import { useTheme } from '@/hooks/use-theme';
import { errorMessage } from '@/lib/error-message';
import { haptics } from '@/lib/haptics';

import { articlesApi, type Article } from '../api/articles-api';
import { ArticleRow } from '../components/article-row';
import { CategoryChips, type CategoryFilter } from '../components/category-chips';

export default function LibraryScreen() {
  const { token } = useAuth();
  const theme = useTheme();
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [articles, setArticles] = useState<Article[] | null>(null);
  const [page, setPage] = useState({ current: 1, last: 1 });
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(
    async (pageNumber = 1) => {
      if (!token) return;
      setError(null);
      try {
        const response = await articlesApi.library(token, {
          category: category === 'all' ? undefined : category,
          page: pageNumber,
        });
        setArticles((previous) => (pageNumber === 1 ? response.data : [...(previous ?? []), ...response.data]));
        setPage({ current: response.metadata.currentPage, last: response.metadata.lastPage });
      } catch (e) {
        setError(errorMessage(e));
      }
    },
    [token, category],
  );

  // Reloaded on each visit: the deck adds to the list.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  function confirmRemove(article: Article) {
    haptics.warning();
    Alert.alert('Retirer de ma liste', article.title, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Retirer',
        style: 'destructive',
        onPress: async () => {
          setArticles((current) => current?.filter((entry) => entry.id !== article.id) ?? null);
          try {
            await articlesApi.removeFromLibrary(token!, article.id);
          } catch (e) {
            Alert.alert('Erreur', errorMessage(e));
            load();
          }
        },
      },
    ]);
  }

  return (
    <ThemedView className="flex-1">
      <SafeAreaView edges={['top']} className="flex-1">
        <FlatList
          data={articles ?? []}
          keyExtractor={(item) => item.id}
          contentContainerClassName="gap-3 px-6 pt-4"
          contentContainerStyle={{ paddingBottom: BottomTabInset + Spacing.four }}
          onEndReachedThreshold={0.5}
          onEndReached={() => {
            if (articles && page.current < page.last) load(page.current + 1);
          }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              tintColor={theme.text}
              onRefresh={async () => {
                setRefreshing(true);
                await load();
                setRefreshing(false);
              }}
            />
          }
          ListHeaderComponent={
            <View className="gap-4 pb-1">
              <ThemedText className="text-[32px] leading-[40px] font-semibold">Ma liste</ThemedText>
              <CategoryChips value={category} onChange={setCategory} />
            </View>
          }
          ListEmptyComponent={
            articles === null ? (
              <ActivityIndicator color={theme.text} />
            ) : (
              <ThemedText type="small" themeColor="textSecondary">
                {error ?? 'Rien ici pour le moment : swipe à droite les articles que tu adores, ils arrivent ici.'}
              </ThemedText>
            )
          }
          renderItem={({ item }) => <ArticleRow article={item} onLongPress={() => confirmRemove(item)} />}
        />
      </SafeAreaView>
    </ThemedView>
  );
}
