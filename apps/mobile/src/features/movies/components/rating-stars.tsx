import { Pressable, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { haptics } from '@/lib/haptics';

type RatingStarsProps = {
  /** 1–10 (half stars as odd values), null when not rated. */
  value: number | null;
  onChange?: (value: number) => void;
};

/** Five stars; tap a star for the full point, tap it again for the half below. */
export function RatingStars({ value, onChange }: RatingStarsProps) {
  return (
    <View className="flex-row items-center gap-2">
      {[1, 2, 3, 4, 5].map((star) => {
        const full = (value ?? 0) >= star * 2;
        const half = !full && value === star * 2 - 1;
        return (
          <Pressable
            key={star}
            accessibilityRole="button"
            accessibilityLabel={`${star} sur 5`}
            disabled={!onChange}
            hitSlop={6}
            onPress={() => {
              haptics.selection();
              onChange?.(value === star * 2 ? star * 2 - 1 : star * 2);
            }}>
            <ThemedText
              className={half ? 'text-[30px] leading-[36px] opacity-50' : 'text-[30px] leading-[36px]'}
              themeColor={full || half ? 'warning' : 'backgroundSelected'}>
              ★
            </ThemedText>
          </Pressable>
        );
      })}
      {value ? (
        <ThemedText type="small" themeColor="textSecondary">
          {(value / 2).toLocaleString()}/5
        </ThemedText>
      ) : null}
    </View>
  );
}
