/**
 * Mirrors the color tokens in src/global.css — keep both in sync. Used where a raw value is needed (tintColor, ActivityIndicator, placeholderTextColor).
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#000000',
    background: '#ffffff',
    backgroundElement: '#F0F0F3',
    backgroundSelected: '#E0E1E6',
    textSecondary: '#60646C',
    danger: '#E5484D',
    dangerSubtle: '#FEEBEC',
    warningSubtle: '#FFEFD6',
    success: '#30A46C',
    warning: '#F76B15',
  },
  dark: {
    text: '#ffffff',
    background: '#000000',
    backgroundElement: '#212225',
    backgroundSelected: '#2E3135',
    textSecondary: '#B0B4BA',
    danger: '#E5484D',
    dangerSubtle: '#3B1219',
    warningSubtle: '#331E0B',
    success: '#30A46C',
    warning: '#F76B15',
  },
} as const;

/** The violet light of onboarding and the deck launch. Same in both themes: always over dark. */
export const ACCENT = {
  solid: '#8B5CF6',
  glowCore: 'rgba(167,139,250,1)',
  glowMid: 'rgba(139,92,246,0.85)',
  glowEdge: 'rgba(109,40,217,0.4)',
  wash: '#6D28D9',
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
