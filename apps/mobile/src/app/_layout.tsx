import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { Appearance, StyleSheet, useColorScheme, View } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { AuthProvider, useAuth } from '@/features/auth/providers/auth-provider';
import { UpdateRequired } from '@/features/update/components/update-required';
import { useUpdateRequired } from '@/features/update/hooks/use-update-required';
import { useOtaUpdates } from '@/hooks/use-ota-updates';

SplashScreen.preventAutoHideAsync();
// The app is always dark: black backgrounds under the orange light. app.json says so for
// native views; this covers the current binary until the next build.
// react-native-web has no setColorScheme, and the release bundle also renders the web server.
Appearance.setColorScheme?.('dark');

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const storeUrl = useUpdateRequired();
  useOtaUpdates();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AuthProvider>
        <AnimatedSplashOverlay />
        <RootNavigator />
      </AuthProvider>
      {/* A build the API no longer serves: covers everything, nothing else is reachable. */}
      {storeUrl && (
        <View style={StyleSheet.absoluteFill}>
          <UpdateRequired storeUrl={storeUrl} />
        </View>
      )}
    </ThemeProvider>
  );
}

function RootNavigator() {
  const { status, user } = useAuth();

  if (status === 'loading') return null;

  const isAuthenticated = status === 'authenticated';
  const profileCompleted = !!user?.profileCompleted;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* Always reachable and declared first: guard changes fall back here, and it redirects. */}
      <Stack.Screen name="index" />

      <Stack.Protected guard={isAuthenticated && profileCompleted}>
        <Stack.Screen name="(app)" />
        {/* Development preview of the blocking update screen, from the account. */}
        <Stack.Screen name="update-preview" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
        {/* Deep link target of the emailed address confirmation (veite://confirm-email). */}
        <Stack.Screen name="confirm-email" options={{ gestureEnabled: false }} />
      </Stack.Protected>

      {/* Signed in but missing first/last name: nothing else is reachable until it's filled. */}
      <Stack.Protected guard={isAuthenticated && !profileCompleted}>
        <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
      </Stack.Protected>

      <Stack.Protected guard={!isAuthenticated}>
        <Stack.Screen name="(guest)" />
      </Stack.Protected>

      {/* Deep link target of the emailed magic link (veite://auth/callback), reachable in both states. */}
      <Stack.Screen name="auth/callback" options={{ gestureEnabled: false }} />
    </Stack>
  );
}
