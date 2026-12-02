import { View, type ViewProps } from 'react-native';

import { ThemeColor } from '@/constants/theme';
import { cn } from '@/lib/cn';

export type ThemedViewProps = ViewProps & {
  type?: ThemeColor;
};

const backgrounds: Record<ThemeColor, string> = {
  text: 'bg-text',
  textSecondary: 'bg-text-secondary',
  background: 'bg-background',
  backgroundElement: 'bg-background-element',
  backgroundSelected: 'bg-background-selected',
  danger: 'bg-danger',
  dangerSubtle: 'bg-danger-subtle',
  warningSubtle: 'bg-warning-subtle',
  success: 'bg-success',
  warning: 'bg-warning',
};

export function ThemedView({ className, type, ...otherProps }: ThemedViewProps) {
  return <View className={cn(backgrounds[type ?? 'background'], className)} {...otherProps} />;
}
