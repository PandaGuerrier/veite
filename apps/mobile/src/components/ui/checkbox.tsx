import { SymbolView } from 'expo-symbols';
import { Pressable, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { cn } from '@/lib/cn';

type CheckboxProps = {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
};

export function Checkbox({ label, description, checked, onChange, disabled }: CheckboxProps) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled }}
      disabled={disabled}
      onPress={() => onChange(!checked)}
      className={cn('flex-row items-start gap-3 active:opacity-70', disabled && 'opacity-50')}>
      <View
        className={cn(
          'mt-0.5 size-6 items-center justify-center rounded-full border-2',
          checked ? 'border-text bg-text' : 'border-background-selected'
        )}>
        {checked && (
          <SymbolView
            name={{ ios: 'checkmark', android: 'check', web: 'check' }}
            size={14}
            weight="bold"
            tintColor={theme.background}
          />
        )}
      </View>
      <View className="flex-1 gap-0.5">
        <ThemedText>{label}</ThemedText>
        {description && (
          <ThemedText type="small" themeColor="textSecondary">
            {description}
          </ThemedText>
        )}
      </View>
    </Pressable>
  );
}
