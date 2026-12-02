import { View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { cn } from '@/lib/cn';

type BadgeVariant = 'neutral' | 'success' | 'warning' | 'danger' | 'filled';

const variants: Record<BadgeVariant, { container: string; text: string }> = {
  neutral: { container: 'bg-background-element', text: 'text-text' },
  success: { container: 'bg-success', text: 'text-white' },
  warning: { container: 'bg-warning', text: 'text-white' },
  danger: { container: 'bg-danger', text: 'text-white' },
  filled: { container: 'bg-black', text: 'text-white' },
};

type BadgeProps = {
  label: string;
  variant?: BadgeVariant;
};

export function Badge({ label, variant = 'neutral' }: BadgeProps) {
  return (
    <View className={cn('self-start rounded-full px-3 py-1', variants[variant].container)}>
      <ThemedText type="smallBold" className={cn('text-[12px] leading-[16px]', variants[variant].text)}>
        {label}
      </ThemedText>
    </View>
  );
}
