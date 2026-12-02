import { StatusBar } from 'expo-status-bar';
import * as Linking from 'expo-linking';
import { Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { SafeAreaView } from '@/components/safe-area-view';
import { Glow } from '@/components/glow';
import { CINEMA, CinemaButton } from '@/features/auth/components/cinema-backdrop';
import { HeadlineWall } from '@/features/auth/components/headline-wall';
import { useShowcaseHeadlines } from '@/features/auth/hooks/use-showcase-headlines';
import { haptics } from '@/lib/haptics';

/**
 * Blocks a build the API no longer serves: drifting headlines washed in orange, the light
 * rising over them, and one way out, the store page.
 */
export function UpdateRequired({ storeUrl, onClose }: { storeUrl: string; onClose?: () => void }) {
  const headlines = useShowcaseHeadlines();

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <StatusBar style="light" />
      <HeadlineWall headlines={headlines} />
      {/* The whole screen turns orange, the headlines still showing through. */}
      <Animated.View
        entering={FadeIn.duration(1400)}
        pointerEvents="none"
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(to bottom, rgba(124,45,18,0.72) 0%, rgba(194,65,12,0.82) 55%, rgba(154,52,18,0.96) 100%)',
        }}
      />
      <Glow mode="rise" />
      <SafeAreaView className="flex-1">
        <View className="flex-1 justify-end gap-8 px-6 pb-4">
          <Animated.View entering={FadeInDown.delay(1100).duration(600)} className="gap-3">
            <Text style={{ color: CINEMA.white, fontSize: 40, lineHeight: 44, fontWeight: '800', letterSpacing: -1 }}>
              Nouvelle version dispo
            </Text>
            <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 17, lineHeight: 24 }}>
              Mets à jour Veite pour continuer à swiper : cette version n&apos;est plus prise en charge.
            </Text>
          </Animated.View>
          <Animated.View entering={FadeIn.delay(1600).duration(500)}>
            <CinemaButton
              title="Mettre à jour"
              onPress={() => {
                haptics.medium();
                Linking.openURL(storeUrl).catch(() => {});
              }}
            />
            {/* Development preview only: the real screen has no way out but the store. */}
            {onClose && (
              <Text onPress={onClose} style={{ color: CINEMA.muted, fontSize: 15, textAlign: 'center', marginTop: 16 }}>
                Fermer l&apos;aperçu
              </Text>
            )}
          </Animated.View>
        </View>
      </SafeAreaView>
    </View>
  );
}
