import { Image } from 'expo-image';
import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { ThemedText } from '@/components/themed-text';
import { Badge } from '@/components/ui/badge';
import { useTheme } from '@/hooks/use-theme';
import { tmdbImage } from '@/lib/tmdb-image';

import type { TitleDetails } from '../api/movies-api';
import { Poster } from './poster';
import { TrailerCard } from './trailer-card';

/** How far the backdrop reaches down the page, from the top of the scroll view. */
const BACKDROP_HEIGHT = 460;

/**
 * The film's backdrop behind the top of the page, fading into the background: bleeds past the
 * p-6 padding of the scroll views it sits in (title page, taste sample sheet).
 */
function Backdrop({ path }: { path: string | null }) {
  const theme = useTheme();
  const uri = tmdbImage(path, 'w780');
  if (!uri) return null;
  return (
    <View pointerEvents="none" className="absolute -top-6 -right-6 -left-6" style={{ height: BACKDROP_HEIGHT }}>
      <Image source={{ uri }} contentFit="cover" blurRadius={4} style={{ flex: 1, opacity: 0.4 }} />
      <Svg style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
        <Defs>
          <LinearGradient id="backdrop-fade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={theme.background} stopOpacity={0.4} />
            <Stop offset="0.5" stopColor={theme.background} stopOpacity={0.7} />
            <Stop offset="1" stopColor={theme.background} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#backdrop-fade)" />
      </Svg>
    </View>
  );
}

/**
 * Backdrop, a big centred poster, the title and its facts, then synopsis and trailer: the
 * read-only part of a title's page, laid out like its public page on the website.
 */
export function TitleOverview({ title }: { title: TitleDetails }) {
  const facts = [
    title.releaseYear,
    title.runtime ? `${title.runtime} min` : null,
    title.seasons ? `${title.seasons} saison${title.seasons > 1 ? 's' : ''}` : null,
    `★ ${title.voteAverage.toFixed(1)}`,
  ].filter(Boolean);

  return (
    <>
      <Backdrop path={title.backdropPath} />
      <View className="gap-6 pt-2">
        <Poster path={title.posterPath} title={title.title} size="w500" className="w-[60%] self-center" />
        <View className="gap-3">
          <ThemedText className="text-[36px] leading-[40px] font-extrabold tracking-tight">{title.title}</ThemedText>
          <ThemedText themeColor="textSecondary">{facts.join(' · ')}</ThemedText>
          <View className="flex-row flex-wrap gap-1.5">
            <Badge label={title.mediaType === 'movie' ? 'Film' : 'Série'} variant="filled" />
            {title.genres.slice(0, 3).map((genre) => (
              <Badge key={genre.id} label={genre.name} />
            ))}
          </View>
        </View>
      </View>

      {title.tagline && (
        <ThemedText type="small" themeColor="textSecondary" className="italic">
          {title.tagline}
        </ThemedText>
      )}
      <ThemedText>{title.overview}</ThemedText>

      {title.directors.length > 0 && (
        <ThemedText type="small">
          <ThemedText type="small" themeColor="textSecondary">
            {title.mediaType === 'movie' ? 'Réalisation : ' : 'Création : '}
          </ThemedText>
          {title.directors.join(', ')}
        </ThemedText>
      )}

      {title.trailer && <TrailerCard trailer={title.trailer} />}
    </>
  );
}
