import { Text, type TextProps } from 'react-native';

import { ThemeColor } from '@/constants/theme';
import { cn } from '@/lib/cn';

export type ThemedTextProps = TextProps & {
  type?: 'default' | 'title' | 'small' | 'smallBold' | 'subtitle' | 'link' | 'linkPrimary' | 'code';
  themeColor?: ThemeColor;
};

const colors: Record<ThemeColor, string> = {
  text: 'text-text',
  textSecondary: 'text-text-secondary',
  background: 'text-background',
  backgroundElement: 'text-background-element',
  backgroundSelected: 'text-background-selected',
  danger: 'text-danger',
  dangerSubtle: 'text-danger-subtle',
  warningSubtle: 'text-warning-subtle',
  success: 'text-success',
  warning: 'text-warning',
};

const types: Record<NonNullable<ThemedTextProps['type']>, string> = {
  default: 'text-[16px] leading-[24px] font-medium',
  small: 'text-[14px] leading-[20px] font-medium',
  smallBold: 'text-[14px] leading-[20px] font-bold',
  title: 'text-5xl leading-[52px] font-semibold',
  subtitle: 'text-[32px] leading-[44px] font-semibold',
  link: 'text-[14px] leading-[30px]',
  linkPrimary: 'text-[14px] leading-[30px] text-[#3c87f7]',
  code: 'font-mono text-[12px] font-medium android:font-bold',
};

export function ThemedText({ className, type = 'default', themeColor, ...rest }: ThemedTextProps) {
  return (
    <Text className={cn(colors[themeColor ?? 'text'], types[type], className)} {...rest} />
  );
}
