import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';

import type { MediaType } from '../api/movies-api';
import { Poster } from './poster';

type TitleTileProps = {
  tmdbId: number;
  mediaType: MediaType;
  title: string;
  posterPath: string | null;
  releaseYear?: number | null;
  /** 1–10, shown as x/5. */
  rating?: number | null;
  subtitle?: string;
};

export function TitleTile({ tmdbId, mediaType, title, posterPath, releaseYear, rating, subtitle }: TitleTileProps) {
  return (
    // No flex-1: in a column with no set height it is a 0 height basis, and the list's first
    // batch of grid rows could collapse to 0, piling their posters under the first row.
    <Pressable
      className="gap-2 active:opacity-70"
      onPress={() => router.push({ pathname: '/title/[mediaType]/[id]', params: { mediaType, id: String(tmdbId) } })}>
      <Poster path={posterPath} title={title} />
      <View>
        <ThemedText type="smallBold" numberOfLines={1}>
          {title}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {subtitle ?? releaseYear ?? '—'}
          {rating ? `  ★ ${(rating / 2).toLocaleString()}` : ''}
        </ThemedText>
      </View>
    </Pressable>
  );
}
