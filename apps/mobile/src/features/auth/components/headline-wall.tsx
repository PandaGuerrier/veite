import { useEffect, useMemo } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { ACCENT } from '@/constants/theme';
import type { Headline } from '@/features/articles/api/articles-api';

const CARD_WIDTH = 230;
const CARD_HEIGHT = 96;
const GAP = 10;
const ROWS = 8;

/**
 * Rows of today's headlines drifting sideways forever, alternately left and right, tilted
 * like a news wall. Each row is drawn twice so the loop has no visible seam.
 */
export function HeadlineWall({ headlines }: { headlines: Headline[] }) {
  const rows = useMemo(() => {
    if (headlines.length === 0) return [];
    return Array.from({ length: ROWS }, (_, row) => {
      // Rotate the list per row so neighbouring rows don't line up the same headlines.
      const offset = (row * 5) % headlines.length;
      return [...headlines.slice(offset), ...headlines.slice(0, offset)].slice(0, 8);
    });
  }, [headlines]);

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
          <HeadlineRow key={index} headlines={row} reverse={index % 2 === 1} speed={52000 + index * 5000} />
        ))}
      </View>
    </View>
  );
}

function HeadlineRow({ headlines, reverse, speed }: { headlines: Headline[]; reverse: boolean; speed: number }) {
  const { width } = useWindowDimensions();
  const rowWidth = headlines.length * (CARD_WIDTH + GAP);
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
      {[...headlines, ...headlines].map((headline, index) => (
        <View
          key={`${headline.title}-${index}`}
          style={{
            width: CARD_WIDTH,
            height: CARD_HEIGHT,
            borderRadius: 20,
            padding: 12,
            justifyContent: 'space-between',
            backgroundColor: '#1c1c1e',
          }}>
          <Text
            numberOfLines={1}
            style={{ color: ACCENT.solid, fontSize: 10, fontWeight: '800', letterSpacing: 1.2, textTransform: 'uppercase' }}>
            {headline.source}
          </Text>
          <Text numberOfLines={2} style={{ color: 'rgba(255,255,255,0.85)', fontSize: 14, lineHeight: 19, fontWeight: '600' }}>
            {headline.title}
          </Text>
        </View>
      ))}
    </Animated.View>
  );
}
