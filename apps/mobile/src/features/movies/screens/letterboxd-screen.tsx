import { File } from 'expo-file-system';
import { router, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Text, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { CINEMA, CinemaButton } from '@/features/auth/components/cinema-backdrop';
import { useAuth } from '@/features/auth/providers/auth-provider';
import { errorMessage } from '@/lib/error-message';
import { haptics } from '@/lib/haptics';

import { moviesApi, type LetterboxdImportResult } from '../api/movies-api';
import { ImportFinale, ImportStage } from '../components/import-stage';
import { LetterboxdExportShot } from '../components/letterboxd-export-shot';

const EXPORT_PAGE = 'https://letterboxd.com/settings/data/';

/** The full export, one step at a time. */
const STEPS = [
  {
    title: 'Exporte tes données',
    text: "Dans Letterboxd, connecte-toi si on te le demande, puis descends jusqu'à « Account Data » et touche « Export your data ».",
  },
  {
    title: 'Choisis le .zip téléchargé',
    text: 'Tous tes films vus, tes notes et ta watchlist arrivent dans Moviess.',
  },
];

/**
 * The Letterboxd import from the account: `mode=profile` with just the pseudo (latest
 * films), otherwise the full export, step by step. Both end in the violet "Import fini".
 */
export default function LetterboxdScreen() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const { token } = useAuth();
  const [result, setResult] = useState<LetterboxdImportResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const shake = useSharedValue(0);

  const close = useCallback(() => (router.canGoBack() ? router.back() : router.replace('/')), []);

  async function run(call: () => Promise<{ data: LetterboxdImportResult }>) {
    setBusy(true);
    setError(null);
    try {
      const { data } = await call();
      // The light's rise ends on its own success haptic.
      setResult(data);
    } catch (e) {
      haptics.error();
      setError(errorMessage(e));
      shake.value = withSequence(
        withTiming(-10, { duration: 50 }),
        withTiming(10, { duration: 80 }),
        withTiming(-6, { duration: 70 }),
        withTiming(6, { duration: 70 }),
        withTiming(0, { duration: 50 }),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <ImportStage done={result !== null} onClose={result ? undefined : close} closeDisabled={busy}>
      {result ? (
        <ImportFinale result={result} />
      ) : (
        <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          {mode === 'profile' ? (
            <ProfileImport
              busy={busy}
              error={error}
              shake={shake}
              onSubmit={(username) => run(() => moviesApi.importLetterboxdProfile(token!, username))}
            />
          ) : (
            <ExportImport
              busy={busy}
              error={error}
              shake={shake}
              onFile={(file) => run(() => moviesApi.importLetterboxd(token!, file))}
            />
          )}
        </KeyboardAvoidingView>
      )}
    </ImportStage>
  );
}

type Shake = SharedValue<number>;

function useShakeStyle(shake: Shake) {
  return useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));
}

function Heading({ eyebrow, title, text }: { eyebrow?: string; title: string; text: string }) {
  return (
    <View className="gap-3">
      {eyebrow && (
        <Text style={{ color: CINEMA.faint, fontSize: 13, fontWeight: '700', letterSpacing: 1 }}>{eyebrow}</Text>
      )}
      <Text style={{ color: CINEMA.white, fontSize: 36, lineHeight: 40, fontWeight: '800', letterSpacing: -1 }}>
        {title}
      </Text>
      <Text style={{ color: CINEMA.muted, fontSize: 16, lineHeight: 23 }}>{text}</Text>
    </View>
  );
}

function ErrorLine({ error }: { error: string | null }) {
  if (!error) return null;
  return (
    <Animated.Text entering={FadeIn.duration(200)} style={{ color: '#FCA5A5', fontSize: 14, lineHeight: 20 }}>
      {error}
    </Animated.Text>
  );
}

/** Just the pseudo: the input arrives once the light has risen. */
function ProfileImport({
  busy,
  error,
  shake,
  onSubmit,
}: {
  busy: boolean;
  error: string | null;
  shake: Shake;
  onSubmit: (username: string) => void;
}) {
  const shakeStyle = useShakeStyle(shake);
  const [username, setUsername] = useState('');
  const trimmed = username.trim();
  const submit = () => {
    if (trimmed === '' || busy) return;
    haptics.medium();
    onSubmit(trimmed);
  };

  return (
    <View className="flex-1 justify-end gap-8 px-6 pb-4">
      <Animated.View entering={FadeInDown.delay(700).duration(600)}>
        <Heading
          title="Import express"
          text={
            busy
              ? 'On récupère tes derniers films…'
              : 'Ton pseudo Letterboxd suffit : tes derniers films vus et notés arrivent dans Moviess. Ton profil doit être public.'
          }
        />
      </Animated.View>
      <Animated.View entering={FadeIn.delay(1200).duration(500)} className="gap-4">
        <Animated.View style={shakeStyle}>
          <TextField
            placeholder="Ton pseudo Letterboxd"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username"
            returnKeyType="go"
            value={username}
            onChangeText={setUsername}
            onSubmitEditing={submit}
            editable={!busy}
            error={error}
          />
        </Animated.View>
        <CinemaButton title="Importer" loading={busy} disabled={trimmed === ''} onPress={submit} />
      </Animated.View>
    </View>
  );
}

/** The full export: download it from Letterboxd, then pick the .zip. */
function ExportImport({
  busy,
  error,
  shake,
  onFile,
}: {
  busy: boolean;
  error: string | null;
  shake: Shake;
  onFile: (file: File) => void;
}) {
  const shakeStyle = useShakeStyle(shake);
  const [step, setStep] = useState(0);
  const current = STEPS[step];

  async function openExport() {
    await WebBrowser.openBrowserAsync(EXPORT_PAGE, {
      presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
    }).catch(() => {});
    // The sheet resolves once closed: the file is downloaded by then.
    goTo(1);
  }

  async function pick() {
    const picked = await File.pickFileAsync({
      mimeTypes: ['application/zip', 'application/x-zip-compressed', 'text/csv', 'text/comma-separated-values'],
    }).catch(() => null);
    if (!picked || picked.canceled) return;
    haptics.medium();
    onFile(picked.result);
  }

  function goTo(next: number) {
    haptics.selection();
    setStep(next);
  }

  let actions: ReactNode;
  if (step === 0) {
    actions = <CinemaButton title="Ouvrir Letterboxd" onPress={() => openExport().catch(() => {})} />;
  } else {
    actions = (
      <>
        <Animated.View style={shakeStyle}>
          <CinemaButton title="Choisir le fichier" loading={busy} onPress={() => pick().catch(() => {})} />
        </Animated.View>
        <ErrorLine error={error} />
      </>
    );
  }

  return (
    <View className="flex-1 justify-end gap-8 px-6 pb-4">
      {/* Keyed by step: each one fades out as the next rises in. */}
      <Animated.View
        key={step}
        entering={FadeInDown.delay(step === 0 ? 700 : 150).duration(500)}
        exiting={FadeOut.duration(150)}>
        <Heading
          eyebrow={`ÉTAPE ${step + 1}/${STEPS.length}`}
          title={current.title}
          text={busy ? 'Import en cours, ça peut prendre une minute…' : current.text}
        />
        {step === 0 && (
          <View className="mt-5">
            <LetterboxdExportShot />
          </View>
        )}
      </Animated.View>
      <StepDots step={step} />
      <Animated.View
        key={`actions-${step}`}
        entering={FadeIn.delay(step === 0 ? 1200 : 300).duration(400)}
        className="gap-4">
        {actions}
        {step === 0 && <Button title="J'ai déjà le fichier" variant="ghost" onPress={() => goTo(1)} />}
        {step > 0 && !busy && (
          <Text
            onPress={() => goTo(step - 1)}
            style={{ color: CINEMA.muted, fontSize: 15, textAlign: 'center' }}>
            Retour
          </Text>
        )}
      </Animated.View>
    </View>
  );
}

function StepDots({ step }: { step: number }) {
  return (
    <View className="flex-row gap-2">
      {STEPS.map((_, index) => (
        <View
          key={index}
          style={{
            height: 4,
            flex: index === step ? 2 : 1,
            borderRadius: 2,
            backgroundColor: index <= step ? CINEMA.white : 'rgba(255,255,255,0.2)',
          }}
        />
      ))}
    </View>
  );
}
