import { ScrollView, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';

import type { TitleSummary } from '../api/movies-api';
import { TitleTile } from './title-tile';

type TitleRowProps = {
  heading: string;
  subtitle?: string;
  titles: (TitleSummary & { watched?: boolean })[];
  /** Side padding of the screen, so the row scrolls edge to edge but starts aligned. */
  inset?: number;
};

/** A horizontal strip of posters under a heading. */
export function TitleRow({ heading, subtitle, titles, inset = 24 }: TitleRowProps) {
  if (titles.length === 0) return null;

  return (
    <View className="gap-3">
      <View className="gap-0.5" style={{ paddingHorizontal: inset }}>
        <ThemedText type="smallBold" className="text-[18px] leading-[24px]">
          {heading}
        </ThemedText>
        {subtitle && (
          <ThemedText type="small" themeColor="textSecondary">
            {subtitle}
          </ThemedText>
        )}
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 12, paddingHorizontal: inset }}>
        {titles.map((title) => (
          <View key={`${title.mediaType}:${title.tmdbId}`} style={{ width: 112 }}>
            <TitleTile {...title} subtitle={title.watched ? '✓ Vu' : undefined} />
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
