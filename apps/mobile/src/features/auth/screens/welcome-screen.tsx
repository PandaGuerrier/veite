import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { SafeAreaView } from '@/components/safe-area-view';

import { CINEMA, CinemaBackdrop, CinemaButton, CinemaLogo } from '../components/cinema-backdrop';

export default function WelcomeScreen() {
  return (
    <CinemaBackdrop>
      <SafeAreaView className="w-full max-w-[400px] flex-1 self-center">
        <View className="flex-1 justify-end gap-6 p-6">
          <CinemaLogo tagline="Ton prochain film, en un swipe." />
          <Text style={{ color: CINEMA.muted, fontSize: 16, lineHeight: 23 }}>
            Dis-nous ton humeur, swipe les propositions, note ce que tu as vu et partage tes coups de cœur avec tes
            amis.
          </Text>
          <CinemaButton title="Commencer" onPress={() => router.push('/login')} />
          <Text style={{ color: CINEMA.faint, fontSize: 12, lineHeight: 16, textAlign: 'center' }}>
            Pas de streaming : on t&apos;aide à choisir, tu regardes où tu veux.
          </Text>
        </View>
      </SafeAreaView>
    </CinemaBackdrop>
  );
}
