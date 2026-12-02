import { Pressable, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { cn } from '@/lib/cn';

export type RadioOption<T extends string> = { label: string; description?: string; value: T };

type RadioGroupProps<T extends string> = {
  label?: string;
  options: RadioOption<T>[];
  value: T | null;
  onChange: (value: T) => void;
};

export function RadioGroup<T extends string>({ label, options, value, onChange }: RadioGroupProps<T>) {
  return (
    <View accessibilityRole="radiogroup" className="gap-3">
      {label && <ThemedText type="smallBold">{label}</ThemedText>}
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            className="flex-row items-start gap-3 active:opacity-70">
            <View
              className={cn(
                'mt-0.5 size-6 items-center justify-center rounded-full border-2',
                selected ? 'border-text' : 'border-background-selected'
              )}>
              {selected && <View className="size-3 rounded-full bg-text" />}
            </View>
            <View className="flex-1 gap-0.5">
              <ThemedText>{option.label}</ThemedText>
              {option.description && (
                <ThemedText type="small" themeColor="textSecondary">
                  {option.description}
                </ThemedText>
              )}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
