import { Image } from 'expo-image';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlowHorizon } from '@/components/glow';
import { SafeAreaView } from '@/components/safe-area-view';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { CategoryChips, type CategoryFilter } from '../components/category-chips';
import { NO_COLOR, SwipeCard, THRESHOLD, YES_COLOR, type SwipeCardHandle } from '../components/swipe-card';
import { useDeck } from '../hooks/use-deck';
import { openArticle } from '../lib/open-article';

export default function DiscoverScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [category, setCategory] = useState<CategoryFilter>('all');
  const { cards, aiRanked, loading, error, start, answer, reset } = useDeck(
    category === 'all' ? undefined : category,
  );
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

  // Dealt again whenever the category changes.
  useEffect(() => {
    start();
  }, [start]);

  return (
    <ThemedView className="flex-1">
      <CardAura key={top?.id} imageUrl={top?.imageUrl ?? null} />
      <Animated.View
        pointerEvents="none"
        style={{ position: 'absolute', inset: 0, backgroundColor: YES_COLOR, opacity: yesBackdrop }}
      />
      <Animated.View
        pointerEvents="none"
        style={{ position: 'absolute', inset: 0, backgroundColor: NO_COLOR, opacity: noBackdrop }}
      />
      <SafeAreaView edges={['top']} className="flex-1">
        {/* The tab bar floats over the screen: keep the action row above it and the home indicator. */}
        <View
          className="flex-1 gap-3 px-4 pt-1"
          style={{ paddingBottom: BottomTabInset + Math.max(insets.bottom - Spacing.three, 0) }}>
          <ThemedText className="px-2 text-[28px] leading-[34px] font-semibold">Aujourd&apos;hui</ThemedText>
          <CategoryChips value={category} onChange={setCategory} inset={16} />

          <View className="flex-1">
            {cards
              .slice(0, 3)
              .map((card, index) => (
                <SwipeCard
                  key={card.id}
                  ref={index === 0 ? topCard : undefined}
                  card={card}
                  aiRanked={aiRanked}
                  active={index === 0}
                  depth={index}
                  drag={index === 0 ? drag : undefined}
                  onPress={() => openArticle(card.url)}
                  onSwiped={answer}
                />
              ))
              .reverse()}

            {!top && (
              <View className="flex-1 items-center justify-center gap-4 rounded-[32px] border border-dashed border-background-selected p-8">
                {loading ? (
                  <>
                    <ActivityIndicator color={theme.text} />
                    <ThemedText type="small" themeColor="textSecondary">
                      On fait ta veille…
                    </ThemedText>
                  </>
                ) : (
                  <>
                    <ThemedText type="small" themeColor="textSecondary" className="text-center">
                      {error ?? 'Tu es à jour : plus rien de neuf ici pour le moment.'}
                    </ThemedText>
                    <Button title="Revoir les articles passés" variant="outline" size="sm" onPress={reset} />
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
              accessibilityLabel="Je m'en fous"
              disabled={!top}
              onPress={() => topCard.current?.swipe('left')}
            />
            <RoundButton
              icon={{ ios: 'safari', android: 'open_in_new', web: 'open_in_new' }}
              small
              accessibilityLabel="Lire l'article"
              disabled={!top}
              onPress={() => top && openArticle(top.url)}
            />
            <RoundButton
              icon={{ ios: 'heart.fill', android: 'favorite', web: 'favorite' }}
              color={YES_COLOR}
              filled
              accessibilityLabel="J'adore"
              disabled={!top}
              onPress={() => topCard.current?.swipe('right')}
            />
          </View>
        </View>
      </SafeAreaView>
    </ThemedView>
  );
}

/**
 * The light behind the deck takes the colours of the top card's picture: the picture itself,
 * blurred until only its tones are left. Without one, the app's orange glow.
 */
function CardAura({ imageUrl }: { imageUrl: string | null }) {
  const [failed, setFailed] = useState(false);

  if (!imageUrl || failed) return <GlowHorizon />;

  return (
    <View pointerEvents="none" style={{ position: 'absolute', inset: 0 }}>
      <Image
        source={{ uri: imageUrl }}
        contentFit="cover"
        blurRadius={70}
        transition={500}
        onError={() => setFailed(true)}
        // Larger than the screen: the blur's soft edges stay outside it.
        style={{ position: 'absolute', top: '-10%', left: '-10%', width: '120%', height: '120%', opacity: 0.7 }}
      />
      {/* Darker at the top for the title and at the bottom for the tab bar. */}
      <View
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(to bottom, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0.35) 40%, rgba(0,0,0,0.3) 75%, rgba(0,0,0,0.6) 100%)',
        }}
      />
    </View>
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
