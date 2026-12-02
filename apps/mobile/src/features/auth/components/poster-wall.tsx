import { Image } from 'expo-image';
import { useEffect, useMemo } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { tmdbImage } from '@/lib/tmdb-image';

const POSTER_WIDTH = 104;
const POSTER_HEIGHT = 156;
const GAP = 10;
const ROWS = 5;

/**
 * Rows of posters drifting sideways forever, alternately left and right, tilted like a
 * streaming home screen. Each row is drawn twice so the loop has no visible seam.
 */
export function PosterWall({ posters }: { posters: string[] }) {
  const rows = useMemo(() => {
    if (posters.length === 0) return [];
    return Array.from({ length: ROWS }, (_, row) => {
      // Rotate the list per row so neighbouring rows don't line up the same posters.
      const offset = (row * 5) % posters.length;
      return [...posters.slice(offset), ...posters.slice(0, offset)].slice(0, 12);
    });
  }, [posters]);

  return (
    <View pointerEvents="none" style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      <View
        style={{
          position: 'absolute',
          top: -60,
          left: -120,
          right: -120,
          gap: GAP,
          transform: [{ rotate: '-8deg' }],
        }}>
        {rows.map((row, index) => (
          <PosterRow key={index} paths={row} reverse={index % 2 === 1} speed={38000 + index * 5000} />
        ))}
      </View>
    </View>
  );
}

function PosterRow({ paths, reverse, speed }: { paths: string[]; reverse: boolean; speed: number }) {
  const { width } = useWindowDimensions();
  const rowWidth = paths.length * (POSTER_WIDTH + GAP);
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = 0;
    progress.value = withRepeat(withTiming(1, { duration: speed, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(progress);
  }, [progress, speed]);

  const style = useAnimatedStyle(() => {
    const shift = progress.value * rowWidth;
    return { transform: [{ translateX: reverse ? shift - rowWidth : -shift }] };
  });

  if (rowWidth === 0 || width === 0) return null;

  return (
    <Animated.View style={[{ flexDirection: 'row', gap: GAP }, style]}>
      {[...paths, ...paths].map((path, index) => (
        <Image
          key={`${path}-${index}`}
          source={{ uri: tmdbImage(path, 'w185') ?? undefined }}
          contentFit="cover"
          transition={300}
          style={{
            width: POSTER_WIDTH,
            height: POSTER_HEIGHT,
            borderRadius: 20,
            backgroundColor: '#1c1c1e',
          }}
        />
      ))}
    </Animated.View>
  );
}
