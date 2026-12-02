import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Text, TextInput, View } from 'react-native';

import { SafeAreaView } from '@/components/safe-area-view';
import { ACCENT } from '@/constants/theme';
import { useAuth } from '@/features/auth/providers/auth-provider';
import { errorMessage } from '@/lib/error-message';

import { CINEMA, CinemaBackdrop, CinemaButton, CinemaLogo } from '../components/cinema-backdrop';
import { normalizeUsername, USERNAME_PATTERN } from '../lib/username';

const FEATURES = [
  'Dis-nous ton humeur, on te trouve un film ou une série.',
  'Swipe : à droite ça te tente, à gauche non, en haut déjà vu.',
  'Note ce que tu as vu, on te propose la suite et des titres proches.',
  'Ajoute tes amis par pseudo et envoie-leur tes coups de cœur.',
];

const WHITE = CINEMA.white;
const MUTED = CINEMA.muted;

export default function OnboardingScreen() {
  const { user, completeProfile, signOut } = useAuth();
  const [step, setStep] = useState<'intro' | 'username'>('intro');
  const [username, setUsername] = useState(() =>
    normalizeUsername(user?.email.split('@')[0] ?? '')
      .replace(/[^a-z0-9_.]/g, '')
      .slice(0, 20),
  );
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const value = normalizeUsername(username);
  const valid = USERNAME_PATTERN.test(value);

  async function submit() {
    if (!valid) return;
    setError(null);
    setLoading(true);
    try {
      await completeProfile({ username: value });
    } catch (e) {
      setError(errorMessage(e));
      setLoading(false);
    }
  }

  return (
    <CinemaBackdrop>
      <SafeAreaView className="flex-1">
        <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View className="flex-1 justify-end gap-6 px-6 pb-4">
            <View className="gap-2">
              <Text
                style={{
                  color: WHITE,
                  fontSize: 44,
                  lineHeight: 48,
                  fontWeight: '800',
                  letterSpacing: -1,
                }}>
                Moviess
              </Text>
              <Text
                style={{
                  color: WHITE,
                  fontSize: 22,
                  lineHeight: 28,
                  fontWeight: '600',
                }}>
                {step === 'intro' ? 'Ton prochain film, en un swipe.' : 'Choisis ton pseudo'}
              </Text>
            </View>

            {step === 'intro' ? (
              <>
                <View className="gap-3">
                  {FEATURES.map((feature) => (
                    <View key={feature} className="flex-row items-start gap-3">
                      <View style={{ width: 8, height: 8, borderRadius: 999, marginTop: 7, backgroundColor: ACCENT.solid }} />
                      <Text
                        style={{
                          flex: 1,
                          color: MUTED,
                          fontSize: 15,
                          lineHeight: 21,
                        }}>
                        {feature}
                      </Text>
                    </View>
                  ))}
                </View>
                <Text
                  style={{
                    color: 'rgba(255,255,255,0.45)',
                    fontSize: 12,
                    lineHeight: 16,
                  }}>
                  Pas de streaming ici : on t&apos;aide à choisir, tu regardes où tu veux.
                </Text>
                <CinemaButton title="Commencer" onPress={() => setStep('username')} />
              </>
            ) : (
              <>
                <Text style={{ color: MUTED, fontSize: 15, lineHeight: 21 }}>
                  C&apos;est avec lui que tes amis te trouvent. 3 à 20 caractères : lettres, chiffres, point ou _.
                </Text>
                <View
                  className="flex-row items-center rounded-full px-5"
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.12)',
                    borderWidth: 1,
                    borderColor: 'rgba(255,255,255,0.2)',
                  }}>
                  <Text style={{ color: MUTED, fontSize: 18 }}>@</Text>
                  <TextInput
                    value={username}
                    onChangeText={(next) => {
                      setUsername(next);
                      setError(null);
                    }}
                    autoFocus
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="username"
                    textContentType="username"
                    maxLength={21}
                    returnKeyType="go"
                    onSubmitEditing={submit}
                    placeholder="pseudo"
                    placeholderTextColor="rgba(255,255,255,0.4)"
                    style={{
                      flex: 1,
                      color: WHITE,
                      fontSize: 18,
                      paddingVertical: 16,
                      paddingLeft: 4,
                    }}
                  />
                </View>
                {error && <Text style={{ color: '#FF6369', fontSize: 14 }}>{error}</Text>}
                <CinemaButton title="C'est parti" loading={loading} disabled={!valid} onPress={submit} />
                <Text onPress={() => setStep('intro')} style={{ color: MUTED, fontSize: 15, textAlign: 'center' }}>
                  Retour
                </Text>
              </>
            )}

            <Text
              onPress={signOut}
              style={{
                color: 'rgba(255,255,255,0.45)',
                fontSize: 13,
                textAlign: 'center',
              }}>
              Se déconnecter
            </Text>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </CinemaBackdrop>
  );
}
