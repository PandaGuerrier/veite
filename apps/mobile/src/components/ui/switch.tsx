import { Switch as NativeSwitch, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { cn } from '@/lib/cn';

type SwitchProps = {
  label: string;
  description?: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
};

export function Switch({ label, description, value, onChange, disabled }: SwitchProps) {
  const theme = useTheme();

  return (
    <View className={cn('flex-row items-center gap-3', disabled && 'opacity-50')}>
      <View className="flex-1 gap-0.5">
        <ThemedText>{label}</ThemedText>
        {description && (
          <ThemedText type="small" themeColor="textSecondary">
            {description}
          </ThemedText>
        )}
      </View>
      <NativeSwitch
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        trackColor={{ false: theme.backgroundSelected, true: theme.success }}
        thumbColor="#ffffff"
        ios_backgroundColor={theme.backgroundSelected}
      />
    </View>
  );
}
