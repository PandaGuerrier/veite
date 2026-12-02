import { Image } from 'expo-image';
import { Pressable, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';

import type { Article } from '../api/articles-api';
import { CATEGORY_LABELS, SEVERITY_COLORS, SEVERITY_LABELS, timeAgo } from '../lib/categories';
import { openArticle } from '../lib/open-article';

type ArticleRowProps = {
  article: Article;
  /** A long press: the list uses it to take the article out. */
  onLongPress?: () => void;
};

/** One article in a list: the search results and the user's list. */
export function ArticleRow({ article, onLongPress }: ArticleRowProps) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`Ouvrir ${article.title}`}
      onPress={() => openArticle(article.url)}
      onLongPress={onLongPress}
      className="flex-row gap-3 rounded-3xl bg-background-element p-3 active:opacity-70">
      {article.imageUrl && (
        <Image
          source={{ uri: article.imageUrl }}
          contentFit="cover"
          transition={200}
          style={{ width: 72, height: 72, borderRadius: 16 }}
        />
      )}
      <View className="flex-1 gap-1">
        <View className="flex-row items-center gap-2">
          <ThemedText type="smallBold" className="text-accent" numberOfLines={1}>
            {CATEGORY_LABELS[article.category]}
          </ThemedText>
          {article.severity && (
            <View className="rounded-full px-2" style={{ backgroundColor: SEVERITY_COLORS[article.severity] }}>
              <ThemedText type="smallBold" className="text-white">
                {SEVERITY_LABELS[article.severity]}
              </ThemedText>
            </View>
          )}
          {article.swipe === 'right' && <ThemedText type="small">♥</ThemedText>}
        </View>
        <ThemedText type="smallBold" className="text-[16px] leading-[21px]" numberOfLines={3}>
          {article.title}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {[article.source?.name, timeAgo(article.publishedAt)].filter(Boolean).join(' · ')}
        </ThemedText>
      </View>
    </Pressable>
  );
}
