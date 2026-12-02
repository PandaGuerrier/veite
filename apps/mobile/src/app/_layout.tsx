import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { Appearance, StyleSheet, useColorScheme, View } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { AuthProvider, useAuth } from '@/features/auth/providers/auth-provider';
import { UpdateRequired } from '@/features/update/components/update-required';
import { useUpdateRequired } from '@/features/update/hooks/use-update-required';
import { useOtaUpdates } from '@/hooks/use-ota-updates';
import { useTheme } from '@/hooks/use-theme';

SplashScreen.preventAutoHideAsync();
// The app is always dark: black backgrounds under the violet light. app.json says so for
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
  const theme = useTheme();

  if (status === 'loading') return null;

  const isAuthenticated = status === 'authenticated';
  const profileCompleted = !!user?.profileCompleted;
  const tasteCompleted = !!user?.tasteCompleted;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* Always reachable and declared first: guard changes fall back here, and it redirects. */}
      <Stack.Screen name="index" />

      <Stack.Protected guard={isAuthenticated && profileCompleted && tasteCompleted}>
        <Stack.Screen name="(app)" />
        {/* Above the tabs; also opened by a tapped share notification. */}
        <Stack.Screen name="title/[mediaType]/[id]" options={{ presentation: 'modal' }} />
        {/* Share sheet of a title (floating button of its page): friends, then the iOS share sheet. */}
        <Stack.Screen
          name="share/[mediaType]/[id]"
          options={{
            presentation: 'formSheet',
            sheetAllowedDetents: 'fitToContents',
            sheetGrabberVisible: true,
            contentStyle: { backgroundColor: theme.background },
          }}
        />
        {/* The lists a title is filed in (floating button of its page, next to Share). */}
        <Stack.Screen
          name="lists/[mediaType]/[id]"
          options={{
            presentation: 'formSheet',
            sheetAllowedDetents: 'fitToContents',
            sheetGrabberVisible: true,
            contentStyle: { backgroundColor: theme.background },
          }}
        />
        {/* Streaming platforms the deck is limited to, from the account tab. */}
        <Stack.Screen name="platforms" options={{ presentation: 'modal' }} />
        {/* Development preview of the blocking update screen, from the account. */}
        <Stack.Screen name="update-preview" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
        {/* Optional rating sheet after a "Déjà vu" swipe. */}
        <Stack.Screen
          name="rate/[mediaType]/[id]"
          options={{
            presentation: 'formSheet',
            sheetAllowedDetents: 'fitToContents',
            sheetGrabberVisible: true,
            // The navigation theme's grey would show under the home indicator.
            contentStyle: { backgroundColor: theme.background },
          }}
        />
        {/* Group pick, and its invite link (moviess://group/CODE). */}
        <Stack.Screen name="group/index" options={{ gestureEnabled: false }} />
        <Stack.Screen name="group/[code]" options={{ gestureEnabled: false }} />
        {/* Letterboxd import from the account: by pseudo, or the full export step by step. */}
        <Stack.Screen name="letterboxd" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
        {/* A Letterboxd export opened with "Open with Moviess" (see +native-intent). */}
        <Stack.Screen name="letterboxd-import" options={{ presentation: 'modal', gestureEnabled: false }} />
        {/* Deep link target of the emailed address confirmation (moviess://confirm-email). */}
        <Stack.Screen name="confirm-email" options={{ gestureEnabled: false }} />
      </Stack.Protected>

      {/* Pseudo chosen, taste not configured yet: the onboarding eras → tastes → evaluation. */}
      <Stack.Protected guard={isAuthenticated && profileCompleted && !tasteCompleted}>
        <Stack.Screen name="taste" options={{ gestureEnabled: false, animation: 'fade' }} />
      </Stack.Protected>

      {/* Signed in but missing first/last name: nothing else is reachable until it's filled. */}
      <Stack.Protected guard={isAuthenticated && !profileCompleted}>
        <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
      </Stack.Protected>

      <Stack.Protected guard={!isAuthenticated}>
        <Stack.Screen name="(guest)" />
      </Stack.Protected>

      {/* Deep link target of the emailed magic link (moviess://auth/callback), reachable in both states. */}
      <Stack.Screen name="auth/callback" options={{ gestureEnabled: false }} />
    </Stack>
  );
}
