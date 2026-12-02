import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { SafeAreaView } from '@/components/safe-area-view';

import { CINEMA, CinemaBackdrop, CinemaButton, CinemaLogo } from '../components/cinema-backdrop';

export default function WelcomeScreen() {
  return (
    <CinemaBackdrop>
      <SafeAreaView className="w-full max-w-[400px] flex-1 self-center">
        <View className="flex-1 justify-end gap-6 p-6">
          <CinemaLogo tagline="Ta veille tech, en un swipe." />
          <Text style={{ color: CINEMA.muted, fontSize: 16, lineHeight: 23 }}>
            Failles de sécurité, nouveaux frameworks, mises à jour : swipe l&apos;actu du jour et garde ce qui
            compte pour toi.
          </Text>
          <CinemaButton title="Commencer" onPress={() => router.push('/login')} />
          <Text style={{ color: CINEMA.faint, fontSize: 12, lineHeight: 16, textAlign: 'center' }}>
            Plus tu swipes, plus ta veille te ressemble.
          </Text>
        </View>
      </SafeAreaView>
    </CinemaBackdrop>
  );
}
