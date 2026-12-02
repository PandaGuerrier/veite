import { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { haptics } from '@/lib/haptics';

/** Two taps (ms from mount), one wave each. */
const TAPS = [500, 1250];
const DURATION = 2100;

/** A big finger tapping the card with a ripple: "touch it to see the details". Plays once. */
export function TapHint({ onDone }: { onDone: () => void }) {
  const finger = useSharedValue(0);
  const press = useSharedValue(1);

  useEffect(() => {
    finger.value = withSequence(
      withTiming(1, { duration: 300, easing: Easing.out(Easing.cubic) }),
      withDelay(DURATION - 900, withTiming(0, { duration: 300 })),
    );
    press.value = withSequence(
      withDelay(TAPS[0], withTiming(0.82, { duration: 140 })),
      withTiming(1, { duration: 160 }),
      withDelay(TAPS[1] - TAPS[0] - 300, withTiming(0.82, { duration: 140 })),
      withTiming(1, { duration: 160 }),
    );
    const timers = [...TAPS.map((at) => setTimeout(haptics.light, at)), setTimeout(onDone, DURATION)];
    return () => timers.forEach(clearTimeout);
    // Plays once per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fingerStyle = useAnimatedStyle(() => ({
    opacity: finger.value,
    transform: [{ translateY: (1 - finger.value) * 30 }, { scale: press.value }],
  }));

  return (
    <View pointerEvents="none" style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
      {TAPS.map((at) => (
        <Ripple key={at} at={at} />
      ))}
      {/* The fingertip sits on the ripple's centre. */}
      <Animated.View style={[{ marginTop: 70 }, fingerStyle]}>
        <Text style={{ fontSize: 76 }}>👆</Text>
      </Animated.View>
    </View>
  );
}

function Ripple({ at }: { at: number }) {
  const wave = useSharedValue(0);

  useEffect(() => {
    wave.value = withDelay(at, withTiming(1, { duration: 700, easing: Easing.out(Easing.quad) }));
  }, [at, wave]);

  const style = useAnimatedStyle(() => ({
    opacity: wave.value === 0 ? 0 : 0.9 * (1 - wave.value),
    transform: [{ scale: 0.4 + wave.value * 1.8 }],
  }));

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          width: 110,
          height: 110,
          borderRadius: 999,
          borderWidth: 3,
          borderColor: '#ffffff',
          backgroundColor: 'rgba(255,255,255,0.15)',
        },
        style,
      ]}
    />
  );
}
