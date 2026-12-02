import { Pressable, ScrollView } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { cn } from '@/lib/cn';
import { haptics } from '@/lib/haptics';

import type { ArticleCategory } from '../api/articles-api';
import { CATEGORY_FILTERS } from '../lib/categories';

export type CategoryFilter = 'all' | ArticleCategory;

type CategoryChipsProps = {
  value: CategoryFilter;
  onChange: (value: CategoryFilter) => void;
  /** Side padding of the screen, so the strip scrolls edge to edge but starts aligned. */
  inset?: number;
};

/** Six categories don't fit a segmented control: a strip of chips that scrolls sideways. */
export function CategoryChips({ value, onChange, inset = 24 }: CategoryChipsProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ flexGrow: 0, marginHorizontal: -inset }}
      contentContainerStyle={{ gap: 8, paddingHorizontal: inset }}>
      {CATEGORY_FILTERS.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => {
              haptics.selection();
              onChange(option.value);
            }}
            className={cn('rounded-full px-4 py-2', selected ? 'bg-text' : 'bg-background-element')}>
            <ThemedText type={selected ? 'smallBold' : 'small'} themeColor={selected ? 'background' : 'textSecondary'}>
              {option.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
