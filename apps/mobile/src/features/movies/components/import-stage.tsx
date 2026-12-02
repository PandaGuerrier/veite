import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SafeAreaView } from '@/components/safe-area-view';
import { ProgressButton } from '@/components/ui/progress-button';
import { VioletGlow } from '@/components/violet-glow';
import { CINEMA } from '@/features/auth/components/cinema-backdrop';
import { PosterWall } from '@/features/auth/components/poster-wall';
import { useShowcasePosters } from '@/features/auth/hooks/use-showcase-posters';

import type { LetterboxdImportResult } from '../api/movies-api';

/** How long "Voir mes films" waits before going to the list by itself. */
const CLOSE_AFTER_MS = 7000;

/** The big line of the ending: what actually arrived in Moviess. */
export function importHeadline(result: LetterboxdImportResult) {
  if (result.watched === 0 && result.watchlist === 0) return 'Rien de nouveau : tout était déjà dans Moviess.';
  const parts: string[] = [];
  if (result.watched > 0) {
    parts.push(
      result.rated > 0 ? `${result.watched} films vus, dont ${result.rated} notés.` : `${result.watched} films vus.`,
    );
  }
  if (result.watchlist > 0) parts.push(`${result.watchlist} ajoutés à ta liste « à voir ».`);
  return parts.join(' ');
}

/** The small print under it: what was skipped, and why. */
export function importDetails(result: LetterboxdImportResult) {
  const lines: string[] = [];
  if (result.unchanged > 0) lines.push(`${result.unchanged} déjà dans Moviess, laissés tels quels.`);
  if (result.notFound.length > 0) {
    const shown = result.notFound.slice(0, 3).join(', ');
    const more = result.notFound.length > 3 ? ` et ${result.notFound.length - 3} autres` : '';
    lines.push(`Introuvables : ${shown}${more}.`);
  }
  if (result.leftOut > 0) lines.push(`${result.leftOut} films de ta watchlist laissés de côté (export trop grand).`);
  return lines;
}

/**
 * The immersive backdrop of the Letterboxd imports: drifting posters, the violet light
 * resting low, and once `done`, the light rising until the whole screen is violet.
 * With `onClose`, a ✕ sits under the status bar, above every layer.
 */
export function ImportStage({
  done,
  onClose,
  closeDisabled,
  children,
}: {
  done: boolean;
  onClose?: () => void;
  closeDisabled?: boolean;
  children: ReactNode;
}) {
  const posters = useShowcasePosters();
  const insets = useSafeAreaInsets();

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <StatusBar style="light" />
      <PosterWall posters={posters} />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(to bottom, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0.6) 30%, rgba(0,0,0,0.88) 70%)',
        }}
      />
      {/* The light fills the screen (with its haptic heartbeat), then the violet wash takes the top too. */}
      <VioletGlow mode="rise" level={done ? 'full' : 'low'} />
      {done && (
        <Animated.View
          entering={FadeIn.delay(900).duration(1900)}
          pointerEvents="none"
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage:
              'linear-gradient(to bottom, rgba(76,29,149,0.78) 0%, rgba(109,40,217,0.86) 55%, rgba(91,33,182,0.97) 100%)',
          }}
        />
      )}
      <SafeAreaView className="flex-1">{children}</SafeAreaView>
      {onClose && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fermer"
          disabled={closeDisabled}
          onPress={onClose}
          hitSlop={12}
          style={{
            position: 'absolute',
            top: insets.top + 8,
            right: 16,
            zIndex: 10,
            width: 44,
            height: 44,
            borderRadius: 22,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(0,0,0,0.45)',
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.18)',
          }}
          className="active:opacity-60">
          <Text style={{ color: CINEMA.white, fontSize: 18, fontWeight: '600' }}>✕</Text>
        </Pressable>
      )}
    </View>
  );
}

/**
 * "Import fini": the counts, and a button that, on tap or after 7 s, closes the
 * import and lands on "Ma liste", where the imported films now are.
 */
export function ImportFinale({ result }: { result: LetterboxdImportResult }) {
  const closed = useRef(false);
  // Stable, so the button's fill doesn't restart; and once only, tap and timer alike.
  // dismissTo pops back to the tabs and selects Library, or replaces when they aren't
  // in the stack (an import opened straight from "Open with Moviess").
  const close = useCallback(() => {
    if (closed.current) return;
    closed.current = true;
    router.dismissTo('/library');
  }, []);
  const details = importDetails(result);

  return (
    <View className="flex-1 justify-end gap-8 px-6 pb-4">
      {/* Speaks once the light has nearly filled the screen. */}
      <Animated.View entering={FadeInDown.delay(2000).duration(700)} className="gap-3">
        <Text style={{ color: CINEMA.white, fontSize: 44, lineHeight: 48, fontWeight: '800', letterSpacing: -1 }}>
          Import fini
        </Text>
        <Text style={{ color: CINEMA.white, fontSize: 20, lineHeight: 27, fontWeight: '600' }}>
          {importHeadline(result)}
        </Text>
        {details.map((line) => (
          <Text key={line} style={{ color: 'rgba(255,255,255,0.75)', fontSize: 14, lineHeight: 20 }}>
            {line}
          </Text>
        ))}
      </Animated.View>
      {/* Mounted with its delay: the 7 s only start once the button is there. */}
      <DelayedMount delayMs={2800}>
        <ProgressButton title="Voir mes films" durationMs={CLOSE_AFTER_MS} onPress={close} />
      </DelayedMount>
    </View>
  );
}

function DelayedMount({ delayMs, children }: { delayMs: number; children: ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), delayMs);
    return () => clearTimeout(timer);
  }, [delayMs]);
  // Holds the button's height while waiting, so the text above doesn't jump.
  if (!ready) return <View style={{ minHeight: 60 }} />;
  return <Animated.View entering={FadeIn.duration(400)}>{children}</Animated.View>;
}
