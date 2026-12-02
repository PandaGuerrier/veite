import { ActivityIndicator, Pressable, type PressableProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { cn } from '@/lib/cn';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

type ButtonProps = PressableProps & {
  title: string;
  loading?: boolean;
  variant?: ButtonVariant;
  size?: ButtonSize;
};

const variants: Record<ButtonVariant, { container: string; text: string }> = {
  primary: { container: 'bg-text', text: 'text-background' },
  secondary: { container: 'bg-background-element', text: 'text-text' },
  // A translucent pill: reads on black as on the violet light, where a grey outline went muddy.
  outline: { container: 'border border-[rgba(255,255,255,0.18)] bg-[rgba(255,255,255,0.1)]', text: 'text-text' },
  ghost: { container: 'bg-transparent active:bg-background-element', text: 'text-text' },
  danger: { container: 'bg-danger', text: 'text-white' },
};

const sizes: Record<ButtonSize, string> = {
  sm: 'min-h-[36px] rounded-full px-4',
  md: 'min-h-[52px] rounded-full px-6',
  lg: 'min-h-[60px] rounded-full px-8',
};

export function Button({
  title,
  loading,
  variant = 'primary',
  size = 'md',
  disabled,
  className,
  ...rest
}: ButtonProps) {
  const theme = useTheme();
  const indicatorColor = {
    primary: theme.background,
    secondary: theme.text,
    outline: theme.text,
    ghost: theme.text,
    danger: '#ffffff',
  }[variant];

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      className={cn(
        'items-center justify-center active:opacity-60',
        sizes[size],
        variants[variant].container,
        (disabled || loading) && 'opacity-50',
        className
      )}
      {...rest}>
      {loading ? (
        <ActivityIndicator color={indicatorColor} />
      ) : (
        <ThemedText
          type={size === 'sm' ? 'small' : 'smallBold'}
          className={cn(variants[variant].text, size === 'lg' && 'text-[16px] leading-[24px]')}>
          {title}
        </ThemedText>
      )}
    </Pressable>
  );
}
