import { File } from 'expo-file-system';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { CINEMA, CinemaButton } from '@/features/auth/components/cinema-backdrop';
import { useAuth } from '@/features/auth/providers/auth-provider';
import { errorMessage } from '@/lib/error-message';
import { haptics } from '@/lib/haptics';

import { moviesApi, type LetterboxdImportResult } from '../api/movies-api';
import { ImportFinale, ImportStage } from '../components/import-stage';

/** Opened by "Open with Moviess" on a Letterboxd export: imports it right away. */
export default function LetterboxdImportScreen() {
  const { file } = useLocalSearchParams<{ file?: string }>();
  const { token } = useAuth();
  const [result, setResult] = useState<LetterboxdImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token || !file) return;
    moviesApi
      .importLetterboxd(token, new File(file))
      .then(({ data }) => setResult(data))
      .catch((e) => {
        haptics.error();
        setError(errorMessage(e));
      });
  }, [token, file]);

  const close = useCallback(() => (router.canGoBack() ? router.back() : router.replace('/')), []);
  const failed = error ?? (file ? null : 'Aucun fichier reçu.');

  return (
    <ImportStage done={result !== null}>
      {result ? (
        <ImportFinale result={result} />
      ) : (
        <View className="flex-1 justify-end gap-8 px-6 pb-4">
          <Animated.View entering={FadeInDown.delay(700).duration(600)} className="gap-3">
            <Text style={{ color: CINEMA.white, fontSize: 36, lineHeight: 40, fontWeight: '800', letterSpacing: -1 }}>
              Import Letterboxd
            </Text>
            <Text style={{ color: failed ? '#FCA5A5' : CINEMA.muted, fontSize: 16, lineHeight: 23 }}>
              {failed ?? 'Import en cours, ça peut prendre une minute…'}
            </Text>
          </Animated.View>
          {failed ? <CinemaButton title="Fermer" onPress={close} /> : <ActivityIndicator color={CINEMA.white} />}
        </View>
      )}
    </ImportStage>
  );
}
