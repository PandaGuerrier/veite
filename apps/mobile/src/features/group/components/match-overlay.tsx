import { useEffect, useState } from 'react';
import { Animated, Easing, Modal, Pressable, useWindowDimensions, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import type { DeckCard } from '@/features/movies/api/movies-api';
import { Poster } from '@/features/movies/components/poster';
import { YES_COLOR } from '@/features/movies/components/swipe-card';

import type { GroupMember } from '../api/group-api';
import { MemberAvatar } from './member-avatar';

// Confetti dots flying out of the poster, in the app's violet and the match green.
const SPARKS = ['#A78BFA', '#30A46C', '#ffffff', '#8B5CF6', '#46C389', '#EDE4FF', '#A78BFA', '#30A46C', '#ffffff', '#8B5CF6', '#46C389', '#EDE4FF'];

type Props = {
  winner: DeckCard;
  unanimous: boolean;
  members: GroupMember[];
  onDismiss: () => void;
  onOpen: () => void;
};

/**
 * The "it's a match" moment: the poster drops in, members slide in from both sides and a
 * burst of emojis flies out. Plain Animated, so it runs the same on iOS, Android and web.
 */
export function MatchOverlay({ winner, unanimous, members, onDismiss, onOpen }: Props) {
  const { width, height } = useWindowDimensions();
  const [backdrop] = useState(() => new Animated.Value(0));
  const [title] = useState(() => new Animated.Value(0));
  const [poster] = useState(() => new Animated.Value(0));
  const [sides] = useState(() => new Animated.Value(0));
  const [burst] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.sequence([
      Animated.timing(backdrop, { toValue: 1, duration: 220, useNativeDriver: true }),
      Animated.parallel([
        Animated.spring(title, { toValue: 1, friction: 5, tension: 120, useNativeDriver: true }),
        Animated.spring(poster, { toValue: 1, friction: 6, tension: 70, useNativeDriver: true }),
        Animated.timing(burst, {
          toValue: 1,
          duration: 1400,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(sides, { toValue: 1, friction: 7, tension: 60, delay: 150, useNativeDriver: true }),
      ]),
    ]).start();
  }, [backdrop, title, poster, sides, burst]);

  const half = Math.ceil(members.length / 2);
  const left = members.slice(0, half);
  const right = members.slice(half);
  const posterWidth = Math.min(width * 0.5, 240);

  return (
    // A modal so it covers the whole screen, header and safe areas included, not just the room.
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={onDismiss}>
      <Animated.View
        style={{ position: 'absolute', inset: 0, opacity: backdrop, backgroundColor: 'rgba(7,7,11,0.96)' }}>
        <Pressable accessibilityLabel="Fermer" onPress={onDismiss} style={{ position: 'absolute', inset: 0 }} />

        {SPARKS.map((spark, index) => {
          const angle = (index / SPARKS.length) * Math.PI * 2;
          const distance = Math.max(width, height) * (0.35 + (index % 3) * 0.08);
          return (
            <Animated.View
              key={index}
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: width / 2 - 7,
                top: height * 0.42,
                width: 10 + (index % 3) * 3,
                height: 10 + (index % 3) * 3,
                borderRadius: 999,
                backgroundColor: spark,
                opacity: burst.interpolate({ inputRange: [0, 0.15, 0.8, 1], outputRange: [0, 1, 1, 0] }),
                transform: [
                  { translateX: burst.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(angle) * distance] }) },
                  { translateY: burst.interpolate({ inputRange: [0, 1], outputRange: [0, Math.sin(angle) * distance] }) },
                  { scale: burst.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0.2, 1.3, 0.8] }) },
                ],
              }}
            />
          );
        })}

        <View pointerEvents="box-none" className="flex-1 items-center justify-center gap-6 px-6">
          <Animated.View
            style={{
              opacity: title,
              transform: [
                { scale: title.interpolate({ inputRange: [0, 1], outputRange: [2.2, 1] }) },
                { rotate: title.interpolate({ inputRange: [0, 1], outputRange: ['-12deg', '-4deg'] }) },
              ],
            }}>
            <ThemedText
              className="text-center text-[44px] leading-[52px] font-bold italic"
              style={{ color: YES_COLOR }}>
              {unanimous ? 'C’est un match !' : 'Le groupe a choisi !'}
            </ThemedText>
          </Animated.View>

          <View pointerEvents="none" className="flex-row items-center justify-center gap-3">
            <Animated.View
              className="gap-2"
              style={{
                transform: [{ translateX: sides.interpolate({ inputRange: [0, 1], outputRange: [-width, 0] }) }],
              }}>
              {left.map((member) => (
                <MemberAvatar key={member.id} member={{ ...member, connected: true }} size={44} />
              ))}
            </Animated.View>

            <Animated.View
              style={{
                width: posterWidth,
                transform: [
                  { translateY: poster.interpolate({ inputRange: [0, 1], outputRange: [-height, 0] }) },
                  { rotate: poster.interpolate({ inputRange: [0, 1], outputRange: ['18deg', '0deg'] }) },
                ],
                shadowColor: YES_COLOR,
                shadowOpacity: 0.6,
                shadowRadius: 24,
              }}>
              <Poster path={winner.posterPath} title={winner.title} size="w500" />
            </Animated.View>

            <Animated.View
              className="gap-2"
              style={{
                transform: [{ translateX: sides.interpolate({ inputRange: [0, 1], outputRange: [width, 0] }) }],
              }}>
              {right.map((member) => (
                <MemberAvatar key={member.id} member={{ ...member, connected: true }} size={44} />
              ))}
            </Animated.View>
          </View>

          <Animated.View style={{ opacity: sides }} className="items-center gap-1">
            <ThemedText className="text-center text-[22px] leading-[28px] font-semibold" style={{ color: '#ffffff' }}>
              {winner.title}
            </ThemedText>
            <ThemedText type="small" className="text-center" style={{ color: 'rgba(255,255,255,0.7)' }}>
              {unanimous ? 'Tout le monde a dit oui.' : 'Le plus aimé du groupe.'}
            </ThemedText>
          </Animated.View>

          <Animated.View style={{ opacity: sides, width: '100%' }} className="gap-2">
            <Pressable
              accessibilityRole="button"
              onPress={onOpen}
              className="min-h-[52px] items-center justify-center rounded-full active:opacity-70"
              style={{ backgroundColor: YES_COLOR }}>
              <ThemedText type="smallBold" style={{ color: '#ffffff' }}>
                Voir le film
              </ThemedText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={onDismiss}
              className="min-h-[52px] items-center justify-center rounded-full active:opacity-60">
              <ThemedText type="smallBold" style={{ color: '#ffffff' }}>
                Continuer
              </ThemedText>
            </Pressable>
          </Animated.View>
        </View>
      </Animated.View>
    </Modal>
  );
}
