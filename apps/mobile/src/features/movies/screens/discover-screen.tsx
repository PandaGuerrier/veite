import { router } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SafeAreaView } from '@/components/safe-area-view';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { VioletGlow } from '@/components/violet-glow';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useAuth } from '@/features/auth/providers/auth-provider';
import { useTheme } from '@/hooks/use-theme';

import { moviesApi, type MediaType, type Mood } from '../api/movies-api';
import { MoodMap } from '../components/mood-map';
import { NO_COLOR, SwipeCard, THRESHOLD, YES_COLOR, type SwipeCardHandle } from '../components/swipe-card';
import { useDeck } from '../hooks/use-deck';

export default function DiscoverScreen() {
  const { token } = useAuth();
  const [moods, setMoods] = useState<Mood[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [mediaType, setMediaType] = useState<MediaType>('movie');
  const [started, setStarted] = useState(false);
  // The violet light crossing the screen between the mood picker and the deck.
  const [launching, setLaunching] = useState(false);
  const [focused, setFocused] = useState<Mood | null>(null);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!token) return;
    moviesApi
      .moods(token)
      .then(({ data }) => setMoods(data))
      .catch((e) => console.warn('Moods not loaded', e));
  }, [token]);

  const sweep = launching && (
    <VioletGlow mode="sweep" onCovered={() => setStarted(true)} onDone={() => setLaunching(false)} />
  );

  const MAX = 3;
  const toggle = (mood: Mood) =>
    setSelected((current) =>
      current.includes(mood.key)
        ? current.filter((key) => key !== mood.key)
        : current.length < MAX
          ? [...current, mood.key]
          : current,
    );

  const picker = (
    <ThemedView className="flex-1">
      <SafeAreaView edges={['top']} className="flex-1">
        <View className="gap-3 px-6 pt-2">
          <View className="flex-row items-center justify-between gap-3">
            <ThemedText className="flex-1 text-[28px] leading-[34px] font-semibold">Quelle est ton humeur ?</ThemedText>
            <Button title="En groupe" variant="secondary" size="sm" onPress={() => router.push('/group')} />
          </View>
          <SegmentedControl
            options={[
              { label: 'Films', value: 'movie' },
              { label: 'Séries', value: 'tv' },
            ]}
            value={mediaType}
            onChange={setMediaType}
          />
        </View>

        {moods.length > 0 ? (
          <MoodMap moods={moods} selected={selected} focused={focused} onFocus={setFocused} onToggle={toggle} />
        ) : (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator />
          </View>
        )}

        <View
          className="gap-3 px-6"
          style={{
            paddingBottom: BottomTabInset + Math.max(insets.bottom - Spacing.three, 0),
          }}>
          <View className="min-h-9 flex-row flex-wrap gap-2">
            {selected.length === 0 ? (
              <ThemedText type="small" themeColor="textSecondary">
                Glisse la carte, tape l&apos;émoji du centre pour le choisir (3 max).
              </ThemedText>
            ) : (
              selected.map((key) => {
                const mood = moods.find((m) => m.key === key);
                if (!mood) return null;
                return (
                  <Pressable
                    key={key}
                    accessibilityRole="button"
                    accessibilityLabel={`Retirer ${mood.label}`}
                    onPress={() => toggle(mood)}
                    className="flex-row items-center gap-1.5 rounded-full bg-text px-3 py-1.5 active:opacity-60">
                    <ThemedText type="small">{mood.emoji}</ThemedText>
                    <ThemedText type="smallBold" themeColor="background">
                      {mood.label} ✕
                    </ThemedText>
                  </Pressable>
                );
              })
            )}
          </View>

          <Button
            title="C'est parti"
            disabled={selected.length === 0 || launching}
            onPress={() => setLaunching(true)}
          />
        </View>
      </SafeAreaView>
    </ThemedView>
  );

  // One parent for both, so the sweep keeps playing while the deck replaces the picker.
  return (
    <View className="flex-1">
      {started ? (
        <Deck
          moods={selected}
          emojis={selected.map((key) => moods.find((mood) => mood.key === key)?.emoji).join(' ')}
          mediaType={mediaType}
          onBack={() => setStarted(false)}
        />
      ) : (
        picker
      )}
      {sweep}
    </View>
  );
}

function Deck({
  moods,
  emojis,
  mediaType,
  onBack,
}: {
  moods: string[];
  emojis: string;
  mediaType: MediaType;
  onBack: () => void;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { cards, aiRanked, loading, error, start, answer, reset, keyOf } = useDeck(moods, mediaType);
  const topCard = useRef<SwipeCardHandle>(null);
  const drag = useRef(new Animated.Value(0)).current;
  const top = cards[0];
  const yesBackdrop = drag.interpolate({
    inputRange: [0, THRESHOLD],
    outputRange: [0, 0.22],
    extrapolate: 'clamp',
  });
  const noBackdrop = drag.interpolate({
    inputRange: [-THRESHOLD, 0],
    outputRange: [0.22, 0],
    extrapolate: 'clamp',
  });

  useEffect(() => {
    start();
  }, [start]);

  return (
    <ThemedView className="flex-1">
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: YES_COLOR,
          opacity: yesBackdrop,
        }}
      />
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: NO_COLOR,
          opacity: noBackdrop,
        }}
      />
      <SafeAreaView edges={['top']} className="flex-1">
        {/* The tab bar floats over the screen: keep the action row above it and the home indicator. */}
        <View
          className="flex-1 gap-3 px-4 pt-1"
          style={{
            paddingBottom: BottomTabInset + Math.max(insets.bottom - Spacing.three, 0),
          }}>
          <View className="flex-row items-center justify-between">
            <ThemedText type="smallBold">
              {emojis} {mediaType === 'movie' ? 'Films' : 'Séries'}
            </ThemedText>
            <Button title="Changer d'humeur" variant="ghost" size="sm" onPress={onBack} />
          </View>

          <View className="flex-1">
            {cards
              .slice(0, 3)
              .map((card, index) => (
                <SwipeCard
                  key={keyOf(card)}
                  ref={index === 0 ? topCard : undefined}
                  card={card}
                  aiRanked={aiRanked}
                  active={index === 0}
                  depth={index}
                  drag={index === 0 ? drag : undefined}
                  onPress={() =>
                    router.push({
                      pathname: '/title/[mediaType]/[id]',
                      params: { mediaType: card.mediaType, id: String(card.tmdbId) },
                    })
                  }
                  onSwiped={(direction) => {
                    answer(direction);
                    if (direction === 'up') {
                      router.push({
                        pathname: '/rate/[mediaType]/[id]',
                        params: {
                          mediaType: card.mediaType,
                          id: String(card.tmdbId),
                          title: card.title,
                        },
                      });
                    }
                  }}
                />
              ))
              .reverse()}

            {!top && (
              <View className="flex-1 items-center justify-center gap-4 rounded-[32px] border border-dashed border-background-selected p-8">
                {loading ? (
                  <>
                    <ActivityIndicator color={theme.text} />
                    <ThemedText type="small" themeColor="textSecondary">
                      On cherche pour toi…
                    </ThemedText>
                  </>
                ) : (
                  <>
                    <ThemedText type="small" themeColor="textSecondary" className="text-center">
                      {error ?? 'Plus rien pour cette humeur. Essaie un autre tag ou recommence.'}
                    </ThemedText>
                    <Button title="Revoir les titres passés" variant="outline" size="sm" onPress={reset} />
                  </>
                )}
              </View>
            )}
          </View>

          <View className="flex-row items-center justify-center gap-5">
            <RoundButton
              icon={{ ios: 'xmark', android: 'close', web: 'close' }}
              color={NO_COLOR}
              filled
              accessibilityLabel="Pas pour moi"
              disabled={!top}
              onPress={() => topCard.current?.swipe('left')}
            />
            <RoundButton
              icon={{
                ios: 'eye.fill',
                android: 'visibility',
                web: 'visibility',
              }}
              small
              accessibilityLabel="Déjà vu"
              disabled={!top}
              onPress={() => topCard.current?.swipe('up')}
            />
            <RoundButton
              icon={{ ios: 'info', android: 'info', web: 'info' }}
              small
              accessibilityLabel="Détails"
              disabled={!top}
              onPress={() =>
                top &&
                router.push({
                  pathname: '/title/[mediaType]/[id]',
                  params: { mediaType: top.mediaType, id: String(top.tmdbId) },
                })
              }
            />
            <RoundButton
              icon={{ ios: 'checkmark', android: 'check', web: 'check' }}
              color={YES_COLOR}
              filled
              accessibilityLabel="Ça me tente"
              disabled={!top}
              onPress={() => topCard.current?.swipe('right')}
            />
          </View>
        </View>
      </SafeAreaView>
    </ThemedView>
  );
}

function RoundButton({
  icon,
  small,
  filled,
  color,
  disabled,
  accessibilityLabel,
  onPress,
}: {
  icon: SymbolViewProps['name'];
  small?: boolean;
  filled?: boolean;
  color?: string;
  disabled?: boolean;
  accessibilityLabel: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      onPress={onPress}
      style={
        color
          ? {
              borderColor: color,
              borderWidth: 2,
              backgroundColor: filled ? color : undefined,
            }
          : undefined
      }
      className={`items-center justify-center rounded-full border active:opacity-60 ${
        small ? 'size-12' : 'size-16'
      } ${filled ? 'border-text bg-text' : 'border-background-selected bg-background'} ${disabled ? 'opacity-40' : ''}`}>
      <SymbolView
        name={icon}
        size={small ? 20 : 28}
        weight="bold"
        tintColor={filled ? (color ? '#ffffff' : theme.background) : (color ?? theme.text)}
      />
    </Pressable>
  );
}
