import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';

type ProgressButtonProps = {
  title: string;
  durationMs: number;
  // Fires on tap, or by itself once the fill reaches the end.
  onPress: () => void;
};

// A primary button that fills up over `durationMs`, then presses itself.
export function ProgressButton({ title, durationMs, onPress }: ProgressButtonProps) {
  const theme = useTheme();
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(1, { duration: durationMs, easing: Easing.linear });
    const timer = setTimeout(onPress, durationMs);
    return () => clearTimeout(timer);
  }, [durationMs, onPress, progress]);

  const fillStyle = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }));

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="min-h-[60px] overflow-hidden rounded-full bg-text active:opacity-60">
      <Animated.View
        style={[{ backgroundColor: theme.background, opacity: 0.18 }, fillStyle]}
        className="absolute inset-y-0 left-0"
      />
      <View className="flex-1 items-center justify-center px-8">
        <ThemedText type="smallBold" className="text-[16px] leading-[24px] text-background">
          {title}
        </ThemedText>
      </View>
    </Pressable>
  );
}
