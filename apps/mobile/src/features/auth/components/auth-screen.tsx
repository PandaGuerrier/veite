import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';

import { SafeAreaView } from '@/components/safe-area-view';
import { ThemedText } from '@/components/themed-text';

import { CinemaBackdrop, CinemaLogo } from './cinema-backdrop';

type AuthScreenProps = {
  title: string;
  subtitle?: string;
  children: ReactNode;
};

/**
 * Headlines on top, the form in a sheet at the bottom. The sheet keeps the theme colours,
 * so the shared fields and buttons stay readable in light and dark mode alike.
 */
export function AuthScreen({ title, subtitle, children }: AuthScreenProps) {
  return (
    <CinemaBackdrop fadeFrom="25%">
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerClassName="grow justify-end" keyboardShouldPersistTaps="handled" bounces={false}>
          <SafeAreaView edges={['top']} className="min-h-40 flex-1 justify-end px-6 pb-6">
            <CinemaLogo />
          </SafeAreaView>
          <View className="rounded-t-[32px] bg-background">
            <SafeAreaView edges={['bottom']} className="w-full max-w-[400px] gap-6 self-center p-6">
              <View className="gap-2">
                <ThemedText type="subtitle">{title}</ThemedText>
                {subtitle && <ThemedText themeColor="textSecondary">{subtitle}</ThemedText>}
              </View>
              {children}
            </SafeAreaView>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </CinemaBackdrop>
  );
}
