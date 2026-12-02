import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  Animated as RNAnimated,
  ScrollView,
  Text,
  View,
} from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut } from 'react-native-reanimated';

import { SafeAreaView } from '@/components/safe-area-view';
import { VioletGlow, type GlowLevel } from '@/components/violet-glow';
import { ACCENT } from '@/constants/theme';
import { CINEMA, CinemaButton } from '@/features/auth/components/cinema-backdrop';
import { PosterWall } from '@/features/auth/components/poster-wall';
import { useShowcasePosters } from '@/features/auth/hooks/use-showcase-posters';
import type { User } from '@/features/auth/api/auth-api';
import { useAuth } from '@/features/auth/providers/auth-provider';
import type { TitleSummary } from '@/features/movies/api/movies-api';
import {
  NO_COLOR,
  SwipeCard,
  THRESHOLD,
  YES_COLOR,
  type SwipeCardHandle,
} from '@/features/movies/components/swipe-card';
import { errorMessage } from '@/lib/error-message';
import { haptics } from '@/lib/haptics';
import { tmdbImage } from '@/lib/tmdb-image';

import { tasteApi, type Era, type Platform, type Taste, type TasteAnswers } from '../api/taste-api';
import { SampleDetailsSheet } from '../components/sample-details-sheet';
import { TapHint } from '../components/tap-hint';

type Step = 'intro' | 'eras' | 'tastes' | 'platforms' | 'evaluation' | 'done';

export default function TasteScreen() {
  const { token, updateUser, signOut } = useAuth();
  const [step, setStep] = useState<Step>('intro');
  const [glow, setGlow] = useState<GlowLevel>('low');
  // Saved, but kept back until "Commencer": handing it over opens the app.
  const [configured, setConfigured] = useState<User | null>(null);
  const [options, setOptions] = useState<{
    maxTastes: number;
    eras: Era[];
    tastes: Taste[];
    providers: Platform[];
  } | null>(null);
  const [eras, setEras] = useState<string[]>([]);
  const [tastes, setTastes] = useState<string[]>([]);
  const [providers, setProviders] = useState<string[]>([]);
  // Horizontal drag of the evaluation's top card, tinting the glow behind everything.
  const [drag] = useState(() => new RNAnimated.Value(0));

  useEffect(() => {
    if (!token) return;
    tasteApi
      .options(token)
      .then(({ data }) => setOptions(data))
      .catch((e) => console.warn('Taste options not loaded', e));
  }, [token]);

  const toggle = (list: string[], key: string, max: number) => {
    if (list.includes(key)) return list.filter((item) => item !== key);
    if (list.length >= max) {
      haptics.warning();
      return list;
    }
    haptics.selection();
    return [...list, key];
  };

  async function finish(samples: TasteAnswers['samples']) {
    if (!token) return;
    const { data } = await tasteApi.save(token, { eras, tastes, providers, samples });
    setConfigured(data);
    setStep('done');
    setGlow('full');
  }

  function enterApp() {
    if (!configured) return;
    setGlow('gone');
    // Once the light has left: the route guard sees `tasteCompleted` and opens the app.
    setTimeout(() => updateUser(configured), 800);
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <StatusBar style="light" />
      {step === 'done' && <FinaleBackdrop />}
      <VioletGlow mode="rise" level={glow} />
      {step === 'evaluation' && <SwipeTint drag={drag} />}
      <SafeAreaView className="flex-1">
        {step === 'intro' && <Intro onStart={() => setStep('eras')} />}

        {step === 'eras' && (
          <Picker
            key="eras"
            title="Ton époque de cinéma"
            hint="Ce que tu regardes vraiment. Plusieurs choix possibles."
            onBack={() => setStep('intro')}
            onNext={() => setStep('tastes')}
            canContinue={eras.length > 0}>
            {options ? (
              <View className="gap-3">
                {options.eras.map((era) => (
                  <Choice
                    key={era.key}
                    emoji={era.emoji}
                    label={era.label}
                    detail={eraYears(era)}
                    selected={eras.includes(era.key)}
                    large
                    onPress={() => setEras((current) => toggle(current, era.key, options.eras.length))}
                  />
                ))}
              </View>
            ) : (
              <ActivityIndicator color={CINEMA.white} />
            )}
          </Picker>
        )}

        {step === 'tastes' && (
          <Picker
            key="tastes"
            title="Ton genre de cinéma"
            hint={`Choisis jusqu'à ${options?.maxTastes ?? 6} genres · ${tastes.length}/${options?.maxTastes ?? 6}`}
            onBack={() => setStep('eras')}
            onNext={() => setStep('platforms')}
            canContinue={tastes.length > 0}>
            {options && (
              <View className="flex-row flex-wrap gap-2.5">
                {options.tastes.map((taste) => (
                  <Choice
                    key={taste.key}
                    emoji={taste.emoji}
                    label={taste.label}
                    selected={tastes.includes(taste.key)}
                    onPress={() => setTastes((current) => toggle(current, taste.key, options.maxTastes))}
                  />
                ))}
              </View>
            )}
          </Picker>
        )}

        {step === 'platforms' && (
          <Picker
            key="platforms"
            title="Tes plateformes"
            hint={
              providers.length
                ? 'On ne te proposera que ce qui est dessus.'
                : 'Aucune cochée : on te propose tous les films et séries.'
            }
            onBack={() => setStep('tastes')}
            onNext={() => setStep('evaluation')}
            canContinue>
            {options && (
              <View className="flex-row flex-wrap gap-2.5">
                {options.providers.map((provider) => (
                  <Choice
                    key={provider.key}
                    logo={provider.logoPath}
                    label={provider.name}
                    selected={providers.includes(provider.key)}
                    onPress={() =>
                      setProviders((current) => toggle(current, provider.key, options.providers.length))
                    }
                  />
                ))}
              </View>
            )}
          </Picker>
        )}

        {step === 'evaluation' && token && (
          <Evaluation
            token={token}
            eras={eras}
            tastes={tastes}
            drag={drag}
            onBack={() => setStep('platforms')}
            onDone={finish}
          />
        )}

        {step === 'done' && <Finale leaving={glow === 'gone'} onStart={enterApp} />}

        {step === 'intro' && (
          <Text onPress={signOut} style={{ color: CINEMA.faint, fontSize: 13, textAlign: 'center', paddingBottom: 8 }}>
            Se déconnecter
          </Text>
        )}
      </SafeAreaView>
    </View>
  );
}

function eraYears({ from, to }: Era) {
  if (from === null) return `avant ${to! + 1}`;
  if (to === null) return `${from} – aujourd'hui`;
  return `${from} – ${to}`;
}

function Intro({ onStart }: { onStart: () => void }) {
  return (
    <View className="flex-1 justify-end gap-8 px-6 pb-4">
      {/* Waits for the glow to arrive before speaking. */}
      <Animated.View entering={FadeInDown.delay(1200).duration(600)} className="gap-3">
        <Text style={{ color: CINEMA.white, fontSize: 40, lineHeight: 44, fontWeight: '800', letterSpacing: -1 }}>
          Configurons ton compte
        </Text>
        <Text style={{ color: CINEMA.muted, fontSize: 17, lineHeight: 24 }}>
          Quelques questions pour savoir ce que tu aimes vraiment, et ne te proposer que ça.
        </Text>
      </Animated.View>
      <Animated.View entering={FadeIn.delay(1700).duration(500)}>
        <CinemaButton title="Commencer" onPress={onStart} />
      </Animated.View>
    </View>
  );
}

/** Trending posters drifting behind the finale's light, dimmed so the text stays readable. */
function FinaleBackdrop() {
  const posters = useShowcasePosters();
  return (
    <Animated.View
      entering={FadeIn.duration(1500)}
      pointerEvents="none"
      style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}>
      <PosterWall posters={posters} />
      <View style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.45)' }} />
    </Animated.View>
  );
}

/** The light has filled the screen: the account is ready. */
function Finale({ leaving, onStart }: { leaving: boolean; onStart: () => void }) {
  if (leaving) return <View className="flex-1" />;
  return (
    <View className="flex-1 justify-end gap-8 px-6 pb-4">
      {/* Speaks once the light has nearly filled the screen. */}
      <Animated.View entering={FadeInDown.delay(1900).duration(700)} exiting={FadeOut.duration(250)} className="gap-3">
        <Text style={{ color: CINEMA.white, fontSize: 40, lineHeight: 44, fontWeight: '800', letterSpacing: -1 }}>
          Ton compte est prêt
        </Text>
        <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 17, lineHeight: 24 }}>
          On sait ce que tu aimes. Place à tes premiers swipes.
        </Text>
      </Animated.View>
      <Animated.View entering={FadeIn.delay(2700).duration(500)} exiting={FadeOut.duration(250)}>
        <CinemaButton title="Commencer" onPress={onStart} />
      </Animated.View>
    </View>
  );
}

function Picker({
  title,
  hint,
  canContinue,
  onBack,
  onNext,
  children,
}: {
  title: string;
  hint: string;
  canContinue: boolean;
  onBack: () => void;
  onNext: () => void;
  children: React.ReactNode;
}) {
  return (
    <Animated.View entering={FadeIn.duration(300)} exiting={FadeOut.duration(150)} className="flex-1">
      <ScrollView contentContainerClassName="flex-grow justify-end gap-6 px-6 pb-4 pt-10">
        <View className="gap-2">
          <Text style={{ color: CINEMA.white, fontSize: 32, lineHeight: 38, fontWeight: '800', letterSpacing: -0.5 }}>
            {title}
          </Text>
          <Text style={{ color: CINEMA.muted, fontSize: 15, lineHeight: 21 }}>{hint}</Text>
        </View>
        {children}
      </ScrollView>
      <View className="gap-3 px-6 pb-4">
        <CinemaButton title="Continuer" disabled={!canContinue} onPress={onNext} />
        <Text onPress={onBack} style={{ color: CINEMA.muted, fontSize: 15, textAlign: 'center' }}>
          Retour
        </Text>
      </View>
    </Animated.View>
  );
}

function Choice({
  emoji,
  logo,
  label,
  detail,
  selected,
  large,
  onPress,
}: {
  emoji?: string;
  /** A TMDB logo path, shown in place of the emoji. */
  logo?: string | null;
  label: string;
  detail?: string;
  selected: boolean;
  large?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      className="flex-row items-center gap-3 rounded-full active:opacity-70"
      style={{
        paddingHorizontal: large ? 22 : 16,
        paddingVertical: large ? 18 : 10,
        backgroundColor: selected ? ACCENT.solid : 'rgba(255,255,255,0.1)',
        borderWidth: 1,
        borderColor: selected ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.18)',
      }}>
      {logo ? (
        <Image
          source={{ uri: tmdbImage(logo, 'w92')! }}
          contentFit="cover"
          style={{ width: 26, height: 26, borderRadius: 999 }}
          accessibilityIgnoresInvertColors
        />
      ) : (
        emoji && <Text style={{ fontSize: large ? 26 : 18 }}>{emoji}</Text>
      )}
      <View className={large ? 'flex-1' : undefined}>
        <Text style={{ color: CINEMA.white, fontSize: large ? 18 : 15, fontWeight: '700' }}>{label}</Text>
        {detail && <Text style={{ color: CINEMA.muted, fontSize: 13 }}>{detail}</Text>}
      </View>
      {large && <Text style={{ color: CINEMA.white, fontSize: 18 }}>{selected ? '✓' : ''}</Text>}
    </Pressable>
  );
}

function Evaluation({
  token,
  eras,
  tastes,
  drag,
  onBack,
  onDone,
}: {
  token: string;
  eras: string[];
  tastes: string[];
  drag: RNAnimated.Value;
  onBack: () => void;
  onDone: (samples: TasteAnswers['samples']) => Promise<void>;
}) {
  const [samples, setSamples] = useState<TitleSummary[] | null>(null);
  const [answers, setAnswers] = useState<TasteAnswers['samples']>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // The first card's tutorial: a tap (details), then a fake swipe right and left.
  const [tutorial, setTutorial] = useState<'tap' | 'swipe' | 'done'>('tap');
  const [details, setDetails] = useState<TitleSummary | null>(null);
  const topCard = useRef<SwipeCardHandle>(null);

  useEffect(() => {
    tasteApi
      .samples(token, { eras, tastes })
      .then(({ data }) => setSamples(data))
      .catch((e) => setError(errorMessage(e)));
  }, [token, eras, tastes, attempt]);

  useEffect(() => {
    if (!samples?.length || tutorial !== 'swipe') return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      await topCard.current?.hint('right');
      if (!cancelled) await topCard.current?.hint('left');
      if (!cancelled) setTutorial('done');
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [samples, tutorial]);

  const retry = () => {
    setError(null);
    setAttempt((count) => count + 1);
  };

  async function answer(title: TitleSummary, liked: boolean) {
    const next = [...answers, { tmdbId: title.tmdbId, mediaType: title.mediaType, liked }];
    setAnswers(next);
    if (!samples || next.length < samples.length) return;

    setSaving(true);
    try {
      await onDone(next);
    } catch (e) {
      haptics.error();
      setError(errorMessage(e));
      setAnswers(answers);
      setSaving(false);
    }
  }

  const current = samples?.[answers.length];
  const ready = !!current && tutorial === 'done' && !saving;

  return (
    <Animated.View entering={FadeIn.duration(300)} className="flex-1 gap-4 px-5 pb-4 pt-4">
      <View className="gap-2">
        <Text style={{ color: CINEMA.white, fontSize: 26, lineHeight: 32, fontWeight: '800' }}>
          {current?.mediaType === 'tv' ? 'Ce genre de série' : 'Ce genre de film'}, ça te plaît ?
        </Text>
        {samples && samples.length > 0 && (
          <View className="flex-row items-center gap-3">
            <View
              className="h-1.5 flex-1 overflow-hidden rounded-full"
              style={{ backgroundColor: 'rgba(255,255,255,0.15)' }}>
              <View
                className="h-full rounded-full"
                style={{ width: `${(answers.length / samples.length) * 100}%`, backgroundColor: ACCENT.solid }}
              />
            </View>
            <Text style={{ color: CINEMA.muted, fontSize: 13, fontWeight: '600' }}>
              {Math.min(answers.length + 1, samples.length)}/{samples.length}
            </Text>
          </View>
        )}
      </View>

      <View className="flex-1">
        {error ? (
          <View className="flex-1 items-center justify-center gap-4">
            <Text style={{ color: '#FF6369', fontSize: 15, textAlign: 'center' }}>{error}</Text>
            {!samples && <CinemaButton title="Réessayer" onPress={retry} />}
          </View>
        ) : !samples || saving ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color={CINEMA.white} />
          </View>
        ) : samples.length === 0 ? (
          <View className="flex-1 items-center justify-center">
            <Text style={{ color: CINEMA.muted, fontSize: 15, textAlign: 'center' }}>
              Aucun titre trouvé pour ces choix. Reviens en arrière et élargis un peu.
            </Text>
          </View>
        ) : (
          samples
            .slice(answers.length, answers.length + 2)
            .map((title, index) => (
              <SwipeCard
                key={`${title.mediaType}:${title.tmdbId}`}
                ref={index === 0 ? topCard : undefined}
                card={{ ...title, pitch: null, match: 0, providers: [] }}
                aiRanked={false}
                showMatch={false}
                allowUp={false}
                active={index === 0 && ready}
                depth={index}
                drag={index === 0 ? drag : undefined}
                onPress={() => setDetails(title)}
                onSwiped={(direction) => answer(title, direction === 'right')}
              />
            ))
            .reverse()
        )}
        {current && tutorial === 'tap' && <TapHint onDone={() => setTutorial('swipe')} />}
      </View>

      {current && !saving && (
        <>
          <View className="flex-row gap-3">
            <AnswerButton
              label="Pas pour moi"
              icon={{ ios: 'xmark', android: 'close', web: 'close' }} disabled={!ready} onPress={() => topCard.current?.swipe('left')} />
            <AnswerButton
              label="J'aime bien"
              icon={{ ios: 'checkmark', android: 'check', web: 'check' }}
              accent
              disabled={!ready}
              onPress={() => topCard.current?.swipe('right')}
            />
          </View>
        </>
      )}
      <Text onPress={onBack} style={{ color: CINEMA.muted, fontSize: 15, textAlign: 'center' }}>
        Retour
      </Text>

      <SampleDetailsSheet title={details} token={token} onClose={() => setDetails(null)} />
    </Animated.View>
  );
}

/** The violet glow turning green (right) or red (left) as the card is dragged. */
function SwipeTint({ drag }: { drag: RNAnimated.Value }) {
  const tint = (color: string, range: number[], output: number[]) => (
    <RNAnimated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        inset: 0,
        backgroundImage: `radial-gradient(ellipse at 50% 100%, ${color} 0%, ${color}B3 30%, ${color}00 70%)`,
        opacity: drag.interpolate({ inputRange: range, outputRange: output, extrapolate: 'clamp' }),
      }}
    />
  );
  return (
    <>
      {tint(YES_COLOR, [0, THRESHOLD], [0, 1])}
      {tint(NO_COLOR, [-THRESHOLD, 0], [1, 0])}
    </>
  );
}

function AnswerButton({
  label,
  icon,
  accent,
  disabled,
  onPress,
}: {
  label: string;
  icon: SymbolViewProps['name'];
  accent?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      className="min-h-[56px] flex-1 flex-row items-center justify-center gap-2 rounded-full active:opacity-70"
      style={{ backgroundColor: accent ? ACCENT.solid : 'rgba(255,255,255,0.12)', opacity: disabled ? 0.5 : 1 }}>
      <SymbolView name={icon} size={18} tintColor={CINEMA.white} />
      <Text style={{ color: CINEMA.white, fontSize: 16, fontWeight: '700' }}>{label}</Text>
    </Pressable>
  );
}
