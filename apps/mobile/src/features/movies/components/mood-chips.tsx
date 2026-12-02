import { Pressable, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { cn } from '@/lib/cn';

import type { Mood } from '../api/movies-api';

type MoodChipsProps = {
  moods: Mood[];
  selected: string[];
  onChange: (selected: string[]) => void;
  max?: number;
};

export function MoodChips({ moods, selected, onChange, max = 3 }: MoodChipsProps) {
  const toggle = (key: string) => {
    if (selected.includes(key)) onChange(selected.filter((mood) => mood !== key));
    else if (selected.length < max) onChange([...selected, key]);
  };

  return (
    <View className="flex-row flex-wrap gap-2">
      {moods.map((mood) => {
        const active = selected.includes(mood.key);
        return (
          <Pressable
            key={mood.key}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => toggle(mood.key)}
            className={cn(
              'flex-row items-center gap-1.5 rounded-full border px-4 py-2',
              active ? 'border-text bg-text' : 'border-background-selected bg-background',
              !active && selected.length >= max && 'opacity-40'
            )}>
            <ThemedText type="small">{mood.emoji}</ThemedText>
            <ThemedText type="small" themeColor={active ? 'background' : 'text'}>
              {mood.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}
