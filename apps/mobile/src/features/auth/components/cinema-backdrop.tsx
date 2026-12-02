import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { useShowcasePosters } from '../hooks/use-showcase-posters';
import { PosterWall } from './poster-wall';

export const CINEMA = {
  white: '#ffffff',
  muted: 'rgba(255,255,255,0.72)',
  faint: 'rgba(255,255,255,0.45)',
};

/**
 * The always-dark backdrop of the screens before the app: drifting posters fading into
 * black. Always dark whatever the system theme: the posters need a cinema-like backdrop.
 */
export function CinemaBackdrop({ children, fadeFrom = '35%' }: { children: ReactNode; fadeFrom?: string }) {
  const posters = useShowcasePosters();

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <StatusBar style="light" />
      <PosterWall posters={posters} />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `linear-gradient(to bottom, rgba(0,0,0,0.3) 0%, rgba(0,0,0,0.55) ${fadeFrom}, #000000 75%)`,
        }}
      />
      {children}
    </View>
  );
}

export function CinemaLogo({ tagline }: { tagline?: string }) {
  return (
    <View className="gap-2">
      <Text style={{ color: CINEMA.white, fontSize: 44, lineHeight: 48, fontWeight: '800', letterSpacing: -1 }}>
        Moviess
      </Text>
      {tagline && (
        <Text style={{ color: CINEMA.white, fontSize: 22, lineHeight: 28, fontWeight: '600' }}>{tagline}</Text>
      )}
    </View>
  );
}

/** The app's primary button is theme-coloured (black in light mode): here it must stay white. */
export function CinemaButton({
  title,
  loading,
  disabled,
  onPress,
}: {
  title: string;
  loading?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 54,
        borderRadius: 999,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: CINEMA.white,
        opacity: disabled ? 0.4 : pressed ? 0.8 : 1,
      })}>
      {loading ? (
        <ActivityIndicator color="#000" />
      ) : (
        <Text style={{ color: '#000', fontSize: 17, fontWeight: '700' }}>{title}</Text>
      )}
    </Pressable>
  );
}
