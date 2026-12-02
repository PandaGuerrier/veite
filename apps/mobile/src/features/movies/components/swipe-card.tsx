import { Image } from 'expo-image';
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, Pressable, useWindowDimensions, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { haptics } from '@/lib/haptics';
import { tmdbImage } from '@/lib/tmdb-image';

import type { DeckCard, SwipeDirection } from '../api/movies-api';

export const THRESHOLD = 110;
export const YES_COLOR = '#30A46C';
export const NO_COLOR = '#E5484D';
export const SEEN_COLOR = '#0090FF';

export type SwipeCardHandle = {
  swipe: (direction: SwipeDirection) => void;
  /** A fake drag towards `direction` and back, to show how swiping works. */
  hint: (direction: 'left' | 'right') => Promise<void>;
};

type SwipeCardProps = {
  card: DeckCard;
  aiRanked: boolean;
  active: boolean;
  depth: number;
  /** Mirrors the top card's horizontal drag, so the screen can tint itself too. */
  drag?: Animated.Value;
  onSwiped: (direction: SwipeDirection) => void;
  /** Swipe up ("Déjà vu"); off where it means nothing, like the onboarding evaluation. */
  allowUp?: boolean;
  /** The "x% pour toi" badge; off for cards that weren't ranked for the user. */
  showMatch?: boolean;
  /** A tap (no drag) on the card: opens the title's details. */
  onPress?: () => void;
};

/**
 * Built on React Native's own PanResponder + Animated, so it runs the same on iOS,
 * Android and web without a gesture library.
 */
export const SwipeCard = forwardRef<SwipeCardHandle, SwipeCardProps>(function SwipeCard(
  { card, aiRanked, active, depth, drag, onSwiped, allowUp = true, showMatch = true, onPress },
  ref,
) {
  const { width, height } = useWindowDimensions();
  const theme = useTheme();
  const position = useRef(new Animated.ValueXY()).current;
  // Place in the stack, animated: the next card slides forward instead of snapping, and a
  // newly dealt card comes up from one row further back.
  const [stack] = useState(() => new Animated.Value(depth === 0 ? 0 : depth + 1));
  useEffect(() => {
    Animated.spring(stack, { toValue: depth, friction: 8, tension: 60, useNativeDriver: false }).start();
  }, [depth, stack]);
  const stackOffset = useMemo(() => stack.interpolate({ inputRange: [0, 1], outputRange: [0, 10] }), [stack]);
  const stackScale = useMemo(
    () => stack.interpolate({ inputRange: [0, 1], outputRange: [1, 0.96] }),
    [stack],
  );
  const translateY = useMemo(() => Animated.add(position.y, stackOffset), [position, stackOffset]);

  // Which way the drag would send the card if released now; a tick each time it changes.
  const zone = useRef<SwipeDirection | null>(null);

  const flyOut = (direction: SwipeDirection) => {
    const to =
      direction === 'right'
        ? { x: width * 1.5, y: 0 }
        : direction === 'left'
          ? { x: -width * 1.5, y: 0 }
          : { x: 0, y: -height };
    if (direction === 'right') haptics.success();
    else if (direction === 'left') haptics.medium();
    else haptics.light();
    if (drag && direction !== 'up') {
      Animated.timing(drag, {
        toValue: direction === 'right' ? THRESHOLD : -THRESHOLD,
        duration: 120,
        useNativeDriver: false,
      }).start();
    }
    Animated.timing(position, {
      toValue: to,
      duration: 220,
      useNativeDriver: false,
    }).start(() => {
      // Eased back rather than reset: a screen tinted by the drag would flash otherwise.
      if (drag) Animated.timing(drag, { toValue: 0, duration: 280, useNativeDriver: false }).start();
      onSwiped(direction);
    });
  };

  const hint = (direction: 'left' | 'right') =>
    new Promise<void>((resolve) => {
      const x = (direction === 'right' ? 1 : -1) * THRESHOLD * 1.15;
      const there = (value: Animated.Value | Animated.ValueXY, to: number | { x: number; y: number }) =>
        Animated.sequence([
          Animated.timing(value, { toValue: to, duration: 480, useNativeDriver: false }),
          Animated.delay(350),
          Animated.spring(value, {
            toValue: typeof to === 'number' ? 0 : { x: 0, y: 0 },
            useNativeDriver: false,
          }),
        ]);
      setTimeout(haptics.selection, 400);
      Animated.parallel([there(position, { x, y: 0 }), ...(drag ? [there(drag, x)] : [])]).start(() =>
        resolve(),
      );
    });

  useImperativeHandle(ref, () => ({ swipe: flyOut, hint }));

  const responder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => active && (Math.abs(g.dx) > 5 || Math.abs(g.dy) > 5),
        // Taken from the tappable card as soon as the finger moves: a drag is a swipe, not a tap.
        onMoveShouldSetPanResponderCapture: (_, g) => active && (Math.abs(g.dx) > 5 || Math.abs(g.dy) > 5),
        onPanResponderMove: (_, g) => {
          position.setValue({ x: g.dx, y: allowUp ? g.dy : 0 });
          drag?.setValue(g.dx);
          const next = releaseDirection(g.dx, g.dy, allowUp);
          if (next !== zone.current) {
            if (next) haptics.selection();
            zone.current = next;
          }
        },
        onPanResponderRelease: (_, g) => {
          zone.current = null;
          const direction = releaseDirection(g.dx, g.dy, allowUp);
          if (direction) return flyOut(direction);
          if (drag)
            Animated.spring(drag, {
              toValue: 0,
              useNativeDriver: false,
            }).start();
          Animated.spring(position, {
            toValue: { x: 0, y: 0 },
            useNativeDriver: false,
          }).start();
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [active, width, height, drag, allowUp],
  );

  const rotate = position.x.interpolate({
    inputRange: [-width, 0, width],
    outputRange: ['-15deg', '0deg', '15deg'],
  });
  const likeOpacity = position.x.interpolate({
    inputRange: [20, THRESHOLD],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });
  const passOpacity = position.x.interpolate({
    inputRange: [-THRESHOLD, -20],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });
  const seenOpacity = position.y.interpolate({
    inputRange: [-THRESHOLD, -20],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });
  const yesTint = position.x.interpolate({
    inputRange: [0, THRESHOLD],
    outputRange: [0, 0.55],
    extrapolate: 'clamp',
  });
  const noTint = position.x.interpolate({
    inputRange: [-THRESHOLD, 0],
    outputRange: [0.55, 0],
    extrapolate: 'clamp',
  });
  const seenTint = position.y.interpolate({
    inputRange: [-THRESHOLD, 0],
    outputRange: [0.45, 0],
    extrapolate: 'clamp',
  });
  const poster = tmdbImage(card.posterPath, 'w780');

  return (
    <Animated.View
      {...(active ? responder.panHandlers : {})}
      pointerEvents={active ? 'auto' : 'none'}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 10 - depth,
        transform: [
          { translateX: position.x },
          { translateY },
          { rotate },
          { scale: stackScale },
        ],
      }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Détails de ${card.title}`}
        disabled={!active || !onPress}
        onPress={() => {
          haptics.light();
          onPress?.();
        }}
        className="flex-1 overflow-hidden rounded-[32px] border border-background-selected bg-background-element">
        {poster && <Image source={{ uri: poster }} contentFit="cover" style={{ position: 'absolute', inset: 0 }} />}

        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: YES_COLOR,
            opacity: yesTint,
          }}
        />
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: NO_COLOR,
            opacity: noTint,
          }}
        />
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: SEEN_COLOR,
            opacity: seenTint,
          }}
        />

        <Animated.View
          style={{
            opacity: likeOpacity,
            position: 'absolute',
            top: 24,
            left: 24,
            transform: [{ rotate: '-12deg' }],
          }}>
          <Stamp label="Ça me tente" color={YES_COLOR} />
        </Animated.View>
        <Animated.View
          style={{
            opacity: passOpacity,
            position: 'absolute',
            top: 24,
            right: 24,
            transform: [{ rotate: '12deg' }],
          }}>
          <Stamp label="Pas pour moi" color={NO_COLOR} />
        </Animated.View>
        <Animated.View
          style={{
            opacity: seenOpacity,
            position: 'absolute',
            top: 24,
            alignSelf: 'center',
          }}>
          <Stamp label="Déjà vu" color={SEEN_COLOR} />
        </Animated.View>

        {/* Fades the poster into the theme background so the text keeps the theme colours. */}
        <View
          className="absolute inset-x-0 bottom-0 gap-2 px-5 pb-5 pt-24"
          style={{
            backgroundImage: `linear-gradient(to bottom, ${theme.background}00 0%, ${theme.background}D9 38%, ${theme.background} 62%)`,
          }}>
          <View className="flex-row flex-wrap gap-2">
            {aiRanked && card.pitch && (
              <View className="rounded-full px-3 py-1" style={{ backgroundColor: theme.backgroundElement }}>
                <ThemedText type="smallBold">Choisi par l&apos;IA</ThemedText>
              </View>
            )}
            {showMatch && (
              <View className="rounded-full px-3 py-1" style={{ backgroundColor: theme.backgroundElement }}>
                <ThemedText type="smallBold">{card.match}% pour toi</ThemedText>
              </View>
            )}
            {card.providers?.map((provider) =>
              provider.logoPath ? (
                <Image
                  key={provider.key}
                  source={{ uri: tmdbImage(provider.logoPath, 'w92')! }}
                  contentFit="cover"
                  accessibilityLabel={`Sur ${provider.name}`}
                  style={{ width: 30, height: 30, borderRadius: 999 }}
                />
              ) : (
                <View key={provider.key} className="rounded-full bg-accent px-3 py-1">
                  <ThemedText type="smallBold" className="text-white">
                    {provider.name}
                  </ThemedText>
                </View>
              ),
            )}
          </View>
          <View className="flex-row items-baseline gap-2">
            <ThemedText className="shrink text-[28px] leading-[34px] font-bold" numberOfLines={2}>
              {card.title}
            </ThemedText>
            {card.releaseYear ? (
              <ThemedText type="small" themeColor="textSecondary">
                {card.releaseYear}
              </ThemedText>
            ) : null}
          </View>
          <ThemedText type="smallBold" themeColor="textSecondary">
            ★ {card.voteAverage.toFixed(1)} / 10
          </ThemedText>
          <ThemedText type="small" numberOfLines={3}>
            {card.pitch ?? card.overview}
          </ThemedText>
        </View>
      </Pressable>
    </Animated.View>
  );
});

function releaseDirection(dx: number, dy: number, allowUp: boolean): SwipeDirection | null {
  if (dx > THRESHOLD) return 'right';
  if (dx < -THRESHOLD) return 'left';
  if (allowUp && dy < -THRESHOLD) return 'up';
  return null;
}

function Stamp({ label, color }: { label: string; color: string }) {
  return (
    <View style={{ borderColor: '#ffffff', borderWidth: 3, backgroundColor: color }} className="rounded-full px-3 py-1">
      <ThemedText style={{ color: '#ffffff' }} className="text-[22px] leading-[30px] font-extrabold uppercase">
        {label}
      </ThemedText>
    </View>
  );
}
