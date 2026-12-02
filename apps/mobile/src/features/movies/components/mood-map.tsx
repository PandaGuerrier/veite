import { useMemo, useState } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
  useCompetingGestures,
  usePanGesture,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { haptics } from '@/lib/haptics';

import type { Mood } from '../api/movies-api';

const SPACING = 62;
const BUBBLE = 56;
const FOCUS_SCALE = 1.4;
const SNAP = { damping: 18, stiffness: 170, mass: 0.8 };

type Point = { x: number; y: number };

/** Hexagonal rings around the centre: the first mood sits in the middle, the rest spiral out. */
function hexSpiral(count: number): Point[] {
  // Axial directions in walking order; each ring starts `ring` steps along the 5th one.
  const directions = [
    [1, 0],
    [1, -1],
    [0, -1],
    [-1, 0],
    [-1, 1],
    [0, 1],
  ];
  const cells: [number, number][] = [[0, 0]];
  for (let ring = 1; cells.length < count; ring++) {
    let q = -ring;
    let r = ring;
    for (const [dq, dr] of directions) {
      for (let step = 0; step < ring && cells.length < count; step++) {
        cells.push([q, r]);
        q += dq;
        r += dr;
      }
    }
  }
  return cells.map(([q, r]) => ({
    x: SPACING * (q + r / 2),
    y: SPACING * (Math.sqrt(3) / 2) * r,
  }));
}

function nearest(points: Point[], x: number, y: number) {
  'worklet';
  let best = 0;
  let bestDistance = Infinity;
  for (let i = 0; i < points.length; i++) {
    const dx = points[i].x - x;
    const dy = points[i].y - y;
    const distance = dx * dx + dy * dy;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = i;
    }
  }
  return best;
}

/** Fisheye: further bubbles are pulled inwards so the shrinking outer rings stay packed. */
function warpRatio(distance: number) {
  'worklet';
  const warped = interpolate(
    distance,
    [0, SPACING, SPACING * 2, SPACING * 3, SPACING * 4, SPACING * 6],
    [0, SPACING * 1.08, SPACING * 1.8, SPACING * 2.35, SPACING * 2.8, SPACING * 3.6],
    Extrapolation.EXTEND,
  );
  return distance > 0.001 ? warped / distance : 1;
}

type MoodMapProps = {
  moods: Mood[];
  selected: string[];
  /** Shown in a pill right next to the centred emoji. */
  focused: Mood | null;
  /** The mood under the centre of the map changed. */
  onFocus: (mood: Mood) => void;
  /** Tap on the centred bubble. */
  onToggle: (mood: Mood) => void;
};

/**
 * A free-roaming field of emojis: drag anywhere, the bubble under the centre grows,
 * and on release the map is pulled ("magnet") onto the nearest one.
 */
export function MoodMap({ moods, selected, focused: focusedMood, onFocus, onToggle }: MoodMapProps) {
  const theme = useTheme();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const points = useMemo(() => hexSpiral(moods.length), [moods.length]);

  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const focused = useSharedValue(0);

  const snapTo = (index: number) => {
    'worklet';
    tx.value = withSpring(-points[index].x, SNAP);
    ty.value = withSpring(-points[index].y, SNAP);
  };

  const focusIndex = (index: number, moved: boolean) => {
    const mood = moods[index];
    if (!mood) return;
    // A tick per emoji the centre lands on, not on the first focus at mount.
    if (moved) haptics.selection();
    onFocus(mood);
  };
  const toggleIndex = (index: number) => {
    const mood = moods[index];
    if (!mood) return;
    haptics.medium();
    onToggle(mood);
  };

  useAnimatedReaction(
    () => nearest(points, -tx.value, -ty.value),
    (index, previous) => {
      if (index === previous) return;
      focused.value = index;
      scheduleOnRN(focusIndex, index, previous !== null);
    },
    [points, moods],
  );

  const pan = usePanGesture({
    minDistance: 4,
    onActivate: () => {
      'worklet';
      startX.value = tx.value;
      startY.value = ty.value;
    },
    onUpdate: (event) => {
      'worklet';
      tx.value = startX.value + event.translationX;
      ty.value = startY.value + event.translationY;
    },
    onDeactivate: (event) => {
      'worklet';
      // Aim where the fling was heading, then let the magnet pull onto that bubble.
      const target = nearest(points, -(tx.value + event.velocityX * 0.18), -(ty.value + event.velocityY * 0.18));
      snapTo(target);
    },
  });

  const tap = useTapGesture({
    onActivate: (event) => {
      'worklet';
      // Hit-test against where bubbles are drawn (after the fisheye), not their grid cells.
      const x = event.x - size.width / 2;
      const y = event.y - size.height / 2;
      let index = -1;
      let best = (BUBBLE / 2) * (BUBBLE / 2);
      for (let i = 0; i < points.length; i++) {
        const vx = points[i].x + tx.value;
        const vy = points[i].y + ty.value;
        const ratio = warpRatio(Math.hypot(vx, vy));
        const dx = vx * ratio - x;
        const dy = vy * ratio - y;
        const distance = dx * dx + dy * dy;
        if (distance < best) {
          best = distance;
          index = i;
        }
      }
      if (index < 0) return;
      if (index === focused.value) scheduleOnRN(toggleIndex, index);
      else snapTo(index);
    },
  });

  const gesture = useCompetingGestures(pan, tap);

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize({ width, height });
  };

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <GestureDetector gesture={gesture}>
        <View className="flex-1 overflow-hidden" onLayout={onLayout}>
          {size.width > 0 && (
            <>
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  width: BUBBLE * FOCUS_SCALE + 10,
                  height: BUBBLE * FOCUS_SCALE + 10,
                  left: size.width / 2 - (BUBBLE * FOCUS_SCALE + 10) / 2,
                  top: size.height / 2 - (BUBBLE * FOCUS_SCALE + 10) / 2,
                  borderRadius: 999,
                  borderWidth: 2,
                  borderStyle: 'dashed',
                  borderColor: theme.backgroundSelected,
                }}
              />
              {moods.map((mood, index) => (
                <Bubble
                  key={mood.key}
                  emoji={mood.emoji}
                  point={points[index]}
                  center={{ x: size.width / 2, y: size.height / 2 }}
                  tx={tx}
                  ty={ty}
                  selected={selected.includes(mood.key)}
                  selectedColor={theme.text}
                  background={theme.backgroundElement}
                />
              ))}
              {focusedMood && (
                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    left: size.width / 2 + (BUBBLE * FOCUS_SCALE) / 2 + 2,
                    top: size.height / 2 - 18,
                    height: 36,
                    justifyContent: 'center',
                    borderRadius: 18,
                    paddingHorizontal: 14,
                    backgroundColor: selected.includes(focusedMood.key) ? theme.text : theme.background,
                    borderWidth: 1,
                    borderColor: theme.backgroundSelected,
                    shadowColor: '#000',
                    shadowOpacity: 0.12,
                    shadowRadius: 8,
                    shadowOffset: { width: 0, height: 2 },
                  }}>
                  <ThemedText
                    type="smallBold"
                    themeColor={selected.includes(focusedMood.key) ? 'background' : 'text'}
                    numberOfLines={1}>
                    {selected.includes(focusedMood.key) ? `✓ ${focusedMood.label}` : focusedMood.label}
                  </ThemedText>
                </View>
              )}
            </>
          )}
        </View>
      </GestureDetector>
    </GestureHandlerRootView>
  );
}

function Bubble({
  emoji,
  point,
  center,
  tx,
  ty,
  selected,
  selectedColor,
  background,
}: {
  emoji: string;
  point: Point;
  center: Point;
  tx: SharedValue<number>;
  ty: SharedValue<number>;
  selected: boolean;
  selectedColor: string;
  background: string;
}) {
  const style = useAnimatedStyle(() => {
    const vx = point.x + tx.value;
    const vy = point.y + ty.value;
    const distance = Math.hypot(vx, vy);
    const ratio = warpRatio(distance);
    const scale = interpolate(
      distance,
      [0, SPACING, SPACING * 2, SPACING * 3, SPACING * 4.5],
      [FOCUS_SCALE, 0.92, 0.68, 0.48, 0.28],
      Extrapolation.CLAMP,
    );
    const opacity = interpolate(distance, [0, SPACING * 3, SPACING * 5], [1, 0.85, 0.1], Extrapolation.CLAMP);
    return {
      opacity,
      transform: [{ translateX: tx.value + vx * (ratio - 1) }, { translateY: ty.value + vy * (ratio - 1) }, { scale }],
    };
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          left: center.x + point.x - BUBBLE / 2,
          top: center.y + point.y - BUBBLE / 2,
          width: BUBBLE,
          height: BUBBLE,
          borderRadius: BUBBLE / 2,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: background,
          borderWidth: selected ? 3 : 0,
          borderColor: selectedColor,
        },
        style,
      ]}>
      <ThemedText style={{ fontSize: 28, lineHeight: 34 }}>{emoji}</ThemedText>
    </Animated.View>
  );
}
