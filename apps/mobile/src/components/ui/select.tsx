import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { cn } from '@/lib/cn';

export type SelectOption<T extends string> = { label: string; value: T };

type SelectProps<T extends string> = {
  label?: string;
  placeholder?: string;
  options: SelectOption<T>[];
  value: T | null;
  onChange: (value: T) => void;
  error?: string | null;
  disabled?: boolean;
};

export function Select<T extends string>({
  label,
  placeholder = 'Sélectionner…',
  options,
  value,
  onChange,
  error,
  disabled,
}: SelectProps<T>) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value);

  return (
    <View className="gap-2">
      {label && <ThemedText type="smallBold">{label}</ThemedText>}
      <Pressable
        accessibilityRole="button"
        disabled={disabled}
        onPress={() => setOpen(true)}
        className={cn(
          'flex-row items-center justify-between rounded-full border-2 border-transparent bg-background-element p-4 active:opacity-70',
          error && 'border-danger',
          disabled && 'opacity-50'
        )}>
        <ThemedText themeColor={selected ? 'text' : 'textSecondary'}>
          {selected?.label ?? placeholder}
        </ThemedText>
        <SymbolView
          name={{ ios: 'chevron.down', android: 'keyboard_arrow_down', web: 'keyboard_arrow_down' }}
          size={16}
          weight="semibold"
          tintColor={theme.textSecondary}
        />
      </Pressable>
      {error && (
        <ThemedText type="small" themeColor="danger">
          {error}
        </ThemedText>
      )}

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable className="flex-1 justify-end bg-black/40" onPress={() => setOpen(false)}>
          <Pressable
            className="max-h-[70%] rounded-t-[32px] bg-background px-4 pt-4"
            style={{ paddingBottom: insets.bottom + 16 }}>
            {label && (
              <ThemedText type="smallBold" themeColor="textSecondary" className="px-2 pb-2">
                {label}
              </ThemedText>
            )}
            <ScrollView>
              {options.map((option) => {
                const isSelected = option.value === value;
                return (
                  <Pressable
                    key={option.value}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    onPress={() => {
                      onChange(option.value);
                      setOpen(false);
                    }}
                    className={cn(
                      'flex-row items-center justify-between rounded-full px-4 py-4 active:bg-background-element',
                      isSelected && 'bg-background-element'
                    )}>
                    <ThemedText type={isSelected ? 'smallBold' : 'small'} className="text-[16px] leading-[24px]">
                      {option.label}
                    </ThemedText>
                    {isSelected && (
                      <SymbolView
                        name={{ ios: 'checkmark', android: 'check', web: 'check' }}
                        size={16}
                        weight="bold"
                        tintColor={theme.text}
                      />
                    )}
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
