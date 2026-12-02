import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { ACCENT } from '@/constants/theme';
import { haptics } from '@/lib/haptics';

const GLOW = `radial-gradient(ellipse at 50% 50%, ${ACCENT.glowCore} 0%, ${ACCENT.glowMid} 28%, ${ACCENT.glowEdge} 48%, rgba(0,0,0,0) 70%)`;

const RISE_MS = 1400;
/** Taps that climb with the glow: soft at the bottom, firmer as it arrives. */
const RISE_HAPTICS: [number, () => void][] = [
  [0, haptics.light],
  [280, haptics.light],
  [560, haptics.medium],
  [840, haptics.medium],
  [RISE_MS, haptics.success],
];

const SWEEP_IN_MS = 650;
const SWEEP_OUT_MS = 750;

/** Where the rising glow stands: resting low, grown to fill the screen, or gone above it. */
export type GlowLevel = 'low' | 'full' | 'gone';

const FILL_MS = 2800;
const LEAVE_MS = 800;
/** A heartbeat that quickens as the light fills the screen. */
const FILL_HAPTICS: [number, () => void][] = [
  [0, haptics.light],
  [500, haptics.light],
  [900, haptics.light],
  [1250, haptics.medium],
  [1550, haptics.medium],
  [1800, haptics.medium],
  [2050, haptics.medium],
  [2250, haptics.medium],
  [FILL_MS, haptics.success],
];

type VioletGlowProps =
  | { mode: 'rise'; level?: GlowLevel }
  /** Crosses the whole screen upwards: swap what's underneath in `onCovered`. */
  | { mode: 'sweep'; onCovered: () => void; onDone: () => void };

/** The app's violet light. Always drawn over a dark or busy screen, never interactive. */
export function VioletGlow(props: VioletGlowProps) {
  const { width, height } = useWindowDimensions();
  const progress = useSharedValue(0);
  const pulse = useSharedValue(1);
  // 0 low, 1 full, 2 gone: added on top of the rise.
  const lift = useSharedValue(0);
  const sweep = props.mode === 'sweep';
  const level = props.mode === 'rise' ? (props.level ?? 'low') : 'low';

  useEffect(() => {
    if (level === 'full') {
      lift.value = withTiming(1, { duration: FILL_MS, easing: Easing.inOut(Easing.cubic) });
      const timers = FILL_HAPTICS.map(([delay, tap]) => setTimeout(tap, delay));
      return () => timers.forEach(clearTimeout);
    }
    if (level === 'gone') {
      haptics.medium();
      lift.value = withTiming(2, { duration: LEAVE_MS, easing: Easing.inOut(Easing.quad) });
    }
  }, [level, lift]);

  useEffect(() => {
    if (props.mode === 'rise') {
      progress.value = withTiming(1, { duration: RISE_MS, easing: Easing.out(Easing.cubic) });
      // Breathes once it has arrived.
      pulse.value = withSequence(
        withTiming(1, { duration: RISE_MS }),
        withRepeat(withTiming(1.08, { duration: 1800, easing: Easing.inOut(Easing.sin) }), -1, true),
      );
      const timers = RISE_HAPTICS.map(([delay, tap]) => setTimeout(tap, delay));
      return () => timers.forEach(clearTimeout);
    }

    const { onCovered, onDone } = props;
    haptics.medium();
    progress.value = withSequence(
      withTiming(0.5, { duration: SWEEP_IN_MS, easing: Easing.out(Easing.cubic) }),
      withTiming(1, { duration: SWEEP_OUT_MS, easing: Easing.inOut(Easing.cubic) }),
    );
    const timers = [
      setTimeout(() => {
        haptics.success();
        onCovered();
      }, SWEEP_IN_MS),
      setTimeout(onDone, SWEEP_IN_MS + SWEEP_OUT_MS),
    ];
    return () => timers.forEach(clearTimeout);
    // Plays once per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The sweep is an arrow twice the screen's height: its solid body hides the screen at 0.5.
  const arrowHeight = height * 2;
  const glowStyle = useAnimatedStyle(() => {
    if (sweep) {
      const translateY = interpolate(progress.value, [0, 0.5, 1], [height, -height * 0.4, -arrowHeight]);
      return { transform: [{ translateY }] };
    }
    // From below the screen to its lower half; then grown over everything, then up and away.
    const rise = interpolate(progress.value, [0, 1], [height, height * 0.45]);
    // Full leaves the top fifth of the screen dark, for what is behind.
    // Leaving, it drifts up while growing and dissolving: moved all the way out, its fading
    // bottom edge would be seen crossing the screen.
    const climb = interpolate(lift.value, [0, 1, 2], [0, -height * 0.2, -height * 0.7]);
    return {
      opacity:
        interpolate(progress.value, [0, 0.3, 1], [0, 0.8, 1]) *
        interpolate(lift.value, [1, 1.3, 2], [1, 0.85, 0], 'clamp'),
      transform: [
        { translateY: rise + climb },
        { scale: pulse.value * interpolate(lift.value, [0, 1, 2], [1, 1.6, 2.4]) },
      ],
    };
  });

  if (sweep) {
    return (
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Animated.View style={[{ position: 'absolute', top: 0, left: 0, width, height: arrowHeight }, glowStyle]}>
          <Arrow width={width} height={arrowHeight} />
        </Animated.View>
      </View>
    );
  }

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Animated.View
        style={[
          {
            position: 'absolute',
            top: 0,
            left: -width * 0.4,
            width: width * 1.8,
            height,
            backgroundImage: GLOW,
          },
          glowStyle,
        ]}
      />
    </View>
  );
}

// Tip at the top centre, soft curved shoulders, the body fading out at the tail.
const ARROW_PATH = 'M50 0 C60 10 80 20 100 24 L100 200 L0 200 L0 24 C20 20 40 10 50 0 Z';

/**
 * An upward arrow of light. The edge is feathered by stacking wider, fainter copies
 * under the main shape: react-native-svg has no reliable blur on every platform.
 */
function Arrow({ width, height }: { width: number; height: number }) {
  const halos = [
    { scale: 1.18, opacity: 0.18 },
    { scale: 1.08, opacity: 0.35 },
    { scale: 1, opacity: 1 },
  ];
  return (
    <Svg width={width} height={height} viewBox="0 0 100 200" preserveAspectRatio="none">
      <Defs>
        <LinearGradient id="violet-arrow" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#EDE4FF" stopOpacity="0.95" />
          <Stop offset="0.06" stopColor={ACCENT.glowCore} stopOpacity="1" />
          <Stop offset="0.3" stopColor={ACCENT.solid} stopOpacity="1" />
          <Stop offset="0.6" stopColor={ACCENT.wash} stopOpacity="0.95" />
          <Stop offset="1" stopColor={ACCENT.wash} stopOpacity="0" />
        </LinearGradient>
      </Defs>
      {halos.map(({ scale, opacity }) => (
        <Path
          key={scale}
          d={ARROW_PATH}
          fill="url(#violet-arrow)"
          opacity={opacity}
          // Grows from the tip, so the halo sits around the edge and not below it.
          transform={`translate(${50 - 50 * scale} ${-4 * (scale - 1) * 10}) scale(${scale} 1)`}
        />
      ))}
    </Svg>
  );
}

/** A still violet light rising from the bottom edge: the calm, ambient version of the glow. */
export function VioletHorizon() {
  return (
    <Animated.View
      entering={FadeIn.duration(900)}
      pointerEvents="none"
      style={{
        position: 'absolute',
        // Wider than the screen so the light fades out before its sides, not at them.
        left: '-40%',
        right: '-40%',
        bottom: 0,
        height: '75%',
        backgroundImage: `radial-gradient(ellipse at 50% 100%, ${ACCENT.glowCore} 0%, ${ACCENT.glowMid} 22%, ${ACCENT.glowEdge} 45%, rgba(109,40,217,0) 72%)`,
      }}
    />
  );
}
