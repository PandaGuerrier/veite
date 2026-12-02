import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import {
  ActivityIndicator,
  Alert,
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';

import { SafeAreaView } from '@/components/safe-area-view';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { VioletHorizon } from '@/components/violet-glow';
import { CINEMA, CinemaButton } from '@/features/auth/components/cinema-backdrop';
import { useAuth } from '@/features/auth/providers/auth-provider';
import { moviesApi, type MediaType, type Mood } from '@/features/movies/api/movies-api';
import { MoodMap } from '@/features/movies/components/mood-map';
import { Poster } from '@/features/movies/components/poster';
import { NO_COLOR, SwipeCard, YES_COLOR, type SwipeCardHandle } from '@/features/movies/components/swipe-card';
import { useTheme } from '@/hooks/use-theme';
import { haptics } from '@/lib/haptics';

import { cardKey, type Room } from '../api/group-api';
import { DevEvents } from '../components/dev-events';
import { InviteFriendsSheet } from '../components/invite-friends-sheet';
import { MatchOverlay } from '../components/match-overlay';
import { MemberAvatar } from '../components/member-avatar';
import { useGroupRoom } from '../hooks/use-group-room';

type GroupRoom = ReturnType<typeof useGroupRoom>;

const MAX_MOODS = 3;

export default function GroupScreen() {
  const params = useLocalSearchParams<{ code?: string }>();
  const group = useGroupRoom();
  const { token } = useAuth();
  const [moods, setMoods] = useState<Mood[]>([]);
  const joined = useRef(false);

  useEffect(() => {
    if (!token) return;
    moviesApi
      .moods(token)
      .then(({ data }) => setMoods(data))
      .catch((e) => console.warn('Moods not loaded', e));
  }, [token]);

  // Opened from an invite link: join straight away, once.
  useEffect(() => {
    if (params.code && !joined.current) {
      joined.current = true;
      group.send({ type: 'join', code: params.code.toUpperCase() });
    }
  }, [params.code, group]);

  useEffect(() => {
    if (!group.error) return;
    Alert.alert('Groupe', group.error);
    group.clearError();
  }, [group]);

  const close = () => {
    if (group.room) group.send({ type: 'leave' });
    if (router.canGoBack()) router.back();
    else router.replace('/discover');
  };

  const { room } = group;

  // Before any room: the dark, cinema-like entry, like the onboarding.
  if (!room) {
    return (
      <View style={{ flex: 1, backgroundColor: '#000' }}>
        <StatusBar style="light" />
        <VioletHorizon />
        <SafeAreaView edges={['top', 'bottom']} className="flex-1">
          <View className="flex-row justify-end px-4 pt-1">
            <Pressable accessibilityRole="button" onPress={close} className="rounded-full px-4 py-2 active:opacity-60">
              <Text style={{ color: CINEMA.white, fontSize: 15, fontWeight: '600' }}>Fermer</Text>
            </Pressable>
          </View>
          <Entry group={group} initialCode={params.code} />
        </SafeAreaView>
      </View>
    );
  }

  return (
    <ThemedView className="flex-1">
      <VioletHorizon />
      <SafeAreaView edges={['top', 'bottom']} className="flex-1">
        <View className="flex-row items-center justify-between px-4 pt-1">
          <ThemedText type="smallBold">
            {/* The lobby shows the code big already. */}
            {room.phase !== 'lobby' ? `Code ${room.code}` : ''}
            {group.status !== 'online' ? `${room.phase !== 'lobby' ? ' · ' : ''}reconnexion…` : ''}
          </ThemedText>
          <Button title="Quitter" variant="ghost" size="sm" onPress={close} />
        </View>

        {room.phase === 'lobby' ? (
          <Lobby group={group} room={room} />
        ) : room.phase === 'moods' ? (
          <MoodStep group={group} room={room} moods={moods} />
        ) : room.phase === 'dealing' ? (
          <Dealing room={room} />
        ) : room.phase === 'voting' ? (
          <Voting group={group} room={room} />
        ) : (
          <Result group={group} room={room} />
        )}
      </SafeAreaView>
      {__DEV__ && <DevEvents room={room} cards={group.cards} />}
    </ThemedView>
  );
}

function Entry({ group, initialCode }: { group: GroupRoom; initialCode?: string }) {
  const [mediaType, setMediaType] = useState<MediaType>('movie');
  const [code, setCode] = useState(initialCode?.toUpperCase() ?? '');
  const valid = /^[A-Z0-9]{6}$/.test(code);
  const online = group.status === 'online';

  return (
    <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerClassName="flex-grow justify-end gap-7 px-6 pb-4"
        keyboardShouldPersistTaps="handled">
        <View className="gap-3">
          <Text style={{ color: CINEMA.white, fontSize: 38, lineHeight: 42, fontWeight: '800', letterSpacing: -1 }}>
            On choisit ensemble ?
          </Text>
          <Text style={{ color: CINEMA.muted, fontSize: 16, lineHeight: 23 }}>
            Jusqu&apos;à 10 potes swipent les mêmes titres, sans voir les votes des autres. Le premier qui fait
            l&apos;unanimité gagne.
          </Text>
        </View>

        <View className="gap-3">
          <View className="flex-row rounded-full p-1" style={{ backgroundColor: 'rgba(255,255,255,0.12)' }}>
            {(
              [
                { label: 'Films', value: 'movie' },
                { label: 'Séries', value: 'tv' },
              ] as const
            ).map((option) => {
              const active = mediaType === option.value;
              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    haptics.selection();
                    setMediaType(option.value);
                  }}
                  className="flex-1 items-center rounded-full py-2.5"
                  style={{ backgroundColor: active ? 'rgba(255,255,255,0.22)' : 'transparent' }}>
                  <Text style={{ color: active ? CINEMA.white : CINEMA.muted, fontSize: 15, fontWeight: '700' }}>
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <CinemaButton
            title="Lancer une partie"
            disabled={!online}
            loading={group.status === 'connecting'}
            onPress={() => {
              haptics.light();
              group.send({ type: 'create', mediaType });
            }}
          />
        </View>

        <View className="gap-3">
          <Text style={{ color: CINEMA.muted, fontSize: 14, textAlign: 'center' }}>Un ami t&apos;a donné un code ?</Text>
          <View
            className="flex-row items-center rounded-full p-1.5 pl-5"
            style={{ backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' }}>
            <TextInput
              value={code}
              onChangeText={(value) => setCode(value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
              placeholder="ABC123"
              placeholderTextColor="rgba(255,255,255,0.35)"
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={6}
              returnKeyType="go"
              onSubmitEditing={() => valid && online && group.send({ type: 'join', code })}
              style={{ flex: 1, color: CINEMA.white, fontSize: 18, fontWeight: '700', letterSpacing: 4, paddingVertical: 10 }}
            />
            <Pressable
              accessibilityRole="button"
              disabled={!valid || !online}
              onPress={() => {
                haptics.light();
                group.send({ type: 'join', code });
              }}
              className="rounded-full px-5 py-3 active:opacity-70"
              style={{ backgroundColor: CINEMA.white, opacity: valid && online ? 1 : 0.35 }}>
              <Text style={{ color: '#000', fontSize: 15, fontWeight: '700' }}>Rejoindre</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Lobby({ group, room }: { group: GroupRoom; room: Room }) {
  const isHost = !!room.members.find((member) => member.id === group.me)?.host;
  const [inviting, setInviting] = useState(false);

  const [copied, setCopied] = useState(false);
  const copyCode = async () => {
    await Clipboard.setStringAsync(room.code);
    haptics.success();
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <View className="flex-1">
      <ScrollView contentContainerClassName="gap-6 px-6 pb-6 pt-4">
        <Pressable
          onPress={copyCode}
          accessibilityRole="button"
          accessibilityLabel={`Copier le code ${room.code}`}
          className="items-center gap-1 rounded-[32px] bg-background-element p-5 active:opacity-70">
          <ThemedText type="small" themeColor="textSecondary">
            Code du salon
          </ThemedText>
          <ThemedText className="text-[40px] leading-[48px] font-bold tracking-[8px]">{room.code}</ThemedText>
          <ThemedText type="small" themeColor={copied ? 'success' : 'textSecondary'}>
            {copied ? 'Code copié ✓' : 'Touche pour copier le code'}
          </ThemedText>
        </Pressable>

        <Button
          title="Inviter des amis"
          variant="secondary"
          disabled={room.members.length >= room.maxMembers}
          onPress={() => {
            haptics.light();
            setInviting(true);
          }}
        />

        <View className="gap-3">
          <ThemedText type="smallBold">
            Dans le salon · {room.members.length}/{room.maxMembers}
            {room.invited.length ? ` · ${room.invited.length} invité${room.invited.length > 1 ? 's' : ''} en route` : ''}
          </ThemedText>
          {room.members.map((member) => (
            <View key={member.id} className="flex-row items-center gap-3">
              <MemberAvatar member={member} />
              <ThemedText type="smallBold" className="flex-1">
                {member.name}
                {member.id === group.me ? ' (toi)' : ''}
              </ThemedText>
              {member.host && (
                <ThemedText type="small" themeColor="textSecondary">
                  Hôte
                </ThemedText>
              )}
            </View>
          ))}
        </View>

        {isHost && (
          <View className="gap-3">
            <ThemedText type="smallBold">On regarde…</ThemedText>
            <SegmentedControl
              options={[
                { label: 'Un film', value: 'movie' },
                { label: 'Une série', value: 'tv' },
              ]}
              value={room.mediaType}
              onChange={(mediaType) => {
                haptics.selection();
                group.send({ type: 'media', mediaType });
              }}
            />
          </View>
        )}
      </ScrollView>

      <InviteFriendsSheet
        visible={inviting}
        room={room}
        onClose={() => setInviting(false)}
        onInvite={(friendIds) => group.send({ type: 'invite', friendIds })}
      />

      <View className="gap-2 px-6 pt-3">
        {isHost ? (
          <>
            <ThemedText type="small" themeColor="textSecondary" className="text-center">
              Lance quand tout le monde est là : personne ne pourra rejoindre ensuite.
            </ThemedText>
            <Button
              title={
                room.members.length < room.minMembers
                  ? 'Invite au moins une personne'
                  : room.members.length === 1
                    ? 'Lancer seul (dev)'
                    : 'Lancer la partie'
              }
              disabled={room.members.length < room.minMembers}
              onPress={() => {
                haptics.medium();
                group.send({ type: 'start' });
              }}
            />
          </>
        ) : (
          <ThemedText type="smallBold" className="py-4 text-center">
            On attend que l&apos;hôte lance la partie…
          </ThemedText>
        )}
      </View>
    </View>
  );
}

function MoodStep({ group, room, moods }: { group: GroupRoom; room: Room; moods: Mood[] }) {
  const me = room.members.find((member) => member.id === group.me);
  const [focused, setFocused] = useState<Mood | null>(null);
  const selected = me?.moods ?? [];
  const ready = !!me?.ready;
  const readyCount = room.members.filter((member) => member.ready).length;

  const toggle = (mood: Mood) => {
    if (ready) return;
    const next = selected.includes(mood.key)
      ? selected.filter((key) => key !== mood.key)
      : selected.length < MAX_MOODS
        ? [...selected, mood.key]
        : selected;
    if (next !== selected) group.send({ type: 'moods', moods: next });
  };

  return (
    <View className="flex-1">
      <View className="gap-3 px-6 pt-2">
        <ThemedText className="text-[24px] leading-[30px] font-semibold">Quelle est ton humeur ?</ThemedText>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="items-center gap-3">
          {room.members.map((member) => (
            <View key={member.id} className="items-center gap-0.5">
              <View className={member.ready ? 'rounded-full border-2 border-success' : 'rounded-full border-2 border-transparent'}>
                <MemberAvatar member={member} size={36} />
              </View>
              <ThemedText type="small" themeColor={member.ready ? 'success' : 'textSecondary'} numberOfLines={1}>
                {member.ready ? '✓ ' : ''}
                {member.id === group.me ? 'Toi' : member.name.split(' ')[0]}
              </ThemedText>
            </View>
          ))}
        </ScrollView>
      </View>

      {moods.length > 0 ? (
        <View className={ready ? 'flex-1 opacity-40' : 'flex-1'} pointerEvents={ready ? 'none' : 'auto'}>
          <MoodMap moods={moods} selected={selected} focused={focused} onFocus={setFocused} onToggle={toggle} />
        </View>
      ) : (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator />
        </View>
      )}

      <View className="gap-3 px-6 pt-2">
        <View className="min-h-9 flex-row flex-wrap gap-2">
          {selected.length === 0 ? (
            <ThemedText type="small" themeColor="textSecondary">
              Glisse la carte, tape l&apos;émoji du centre pour le choisir ({MAX_MOODS} max).
            </ThemedText>
          ) : (
            selected.map((key) => {
              const mood = moods.find((entry) => entry.key === key);
              if (!mood) return null;
              return (
                <Pressable
                  key={key}
                  accessibilityRole="button"
                  accessibilityLabel={`Retirer ${mood.label}`}
                  disabled={ready}
                  onPress={() => toggle(mood)}
                  className="flex-row items-center gap-1.5 rounded-full bg-text px-3 py-1.5 active:opacity-60">
                  <ThemedText type="small">{mood.emoji}</ThemedText>
                  <ThemedText type="smallBold" themeColor="background">
                    {mood.label}
                    {ready ? '' : ' ✕'}
                  </ThemedText>
                </Pressable>
              );
            })
          )}
        </View>

        <ThemedText type="small" themeColor="textSecondary" className="text-center">
          {readyCount}/{room.members.length} prêts · le vote démarre dès que tout le monde a choisi
        </ThemedText>
        <Button
          title={ready ? 'Changer mon humeur' : "C'est mon humeur"}
          variant={ready ? 'outline' : 'primary'}
          disabled={!ready && selected.length === 0}
          onPress={() => {
            haptics.medium();
            group.send({ type: 'ready', ready: !ready });
          }}
        />
      </View>
    </View>
  );
}

function Dealing({ room }: { room: Room }) {
  const theme = useTheme();
  return (
    <View className="flex-1 items-center justify-center gap-4 px-8">
      <ActivityIndicator color={theme.text} />
      <ThemedText type="small" themeColor="textSecondary" className="text-center">
        L&apos;IA cherche ce qui plaira à tout le monde ({room.members.length} joueurs)…
      </ThemedText>
    </View>
  );
}

function Progress({ room, me }: { room: Room; me: string | null }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-3 px-4">
      {room.members.map((member) => (
        <View key={member.id} className="items-center gap-1">
          <MemberAvatar member={member} size={32} />
          <ThemedText type="small" themeColor={member.answered === room.total ? 'success' : 'textSecondary'}>
            {member.id === me ? 'Toi' : member.name.split(' ')[0]} {member.answered}/{room.total}
          </ThemedText>
        </View>
      ))}
    </ScrollView>
  );
}

function Voting({ group, room }: { group: GroupRoom; room: Room }) {
  const theme = useTheme();
  const topCard = useRef<SwipeCardHandle>(null);
  const [drag] = useState(() => new Animated.Value(0));
  const top = group.cards[0];
  const yesBackdrop = drag.interpolate({ inputRange: [0, 110], outputRange: [0, 0.22], extrapolate: 'clamp' });
  const noBackdrop = drag.interpolate({ inputRange: [-110, 0], outputRange: [0.22, 0], extrapolate: 'clamp' });

  return (
    <View className="flex-1">
      <Animated.View
        pointerEvents="none"
        style={{ position: 'absolute', inset: 0, backgroundColor: YES_COLOR, opacity: yesBackdrop }}
      />
      <Animated.View
        pointerEvents="none"
        style={{ position: 'absolute', inset: 0, backgroundColor: NO_COLOR, opacity: noBackdrop }}
      />
      <View className="py-2">
        <Progress room={room} me={group.me} />
      </View>

      <View className="flex-1 px-4">
        {group.cards
          .slice(0, 3)
          .map((card, index) => (
            <SwipeCard
              key={cardKey(card)}
              ref={index === 0 ? topCard : undefined}
              card={card}
              aiRanked={room.aiRanked}
              active={index === 0}
              depth={index}
              drag={index === 0 ? drag : undefined}
              // A modal above the room: the socket stays connected underneath.
              onPress={() =>
                router.push({
                  pathname: '/title/[mediaType]/[id]',
                  params: { mediaType: card.mediaType, id: String(card.tmdbId) },
                })
              }
              // "Déjà vu" (up) means not tonight for this member.
              onSwiped={(direction) => group.vote(card, direction === 'right')}
            />
          ))
          .reverse()}

        {!top && (
          <View className="flex-1 items-center justify-center gap-3 rounded-[32px] border border-dashed border-background-selected p-8">
            <ActivityIndicator color={theme.text} />
            <ThemedText type="small" themeColor="textSecondary" className="text-center">
              Tu as tout vu ! On attend les autres…
            </ThemedText>
          </View>
        )}
      </View>

      <View className="flex-row items-center justify-center gap-6 py-4">
        <VoteButton label="Non" color={NO_COLOR} disabled={!top} onPress={() => topCard.current?.swipe('left')} />
        <VoteButton label="Oui" color={YES_COLOR} disabled={!top} onPress={() => topCard.current?.swipe('right')} />
      </View>
    </View>
  );
}

function VoteButton({
  label,
  color,
  disabled,
  onPress,
}: {
  label: string;
  color: string;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label === 'Oui' ? 'Ça me tente' : 'Pas pour moi'}
      disabled={disabled}
      onPress={onPress}
      style={{ backgroundColor: color }}
      className={`size-16 items-center justify-center rounded-full active:opacity-60 ${disabled ? 'opacity-40' : ''}`}>
      <ThemedText type="smallBold" className="text-white">
        {label}
      </ThemedText>
    </Pressable>
  );
}

function Result({ group, room }: { group: GroupRoom; room: Room }) {
  const isHost = room.members.find((member) => member.id === group.me)?.host;
  const result = room.result;
  const winner = result?.winner;
  // Mounted fresh at each round's end, so the celebration plays once per round.
  const [celebrating, setCelebrating] = useState(!!winner);
  const openWinner = () => {
    if (!winner) return;
    setCelebrating(false);
    router.push({
      pathname: '/title/[mediaType]/[id]',
      params: { mediaType: winner.mediaType, id: String(winner.tmdbId) },
    });
  };

  return (
    <View className="flex-1">
    <ScrollView contentContainerClassName="items-center gap-5 px-6 pb-10 pt-4">
      {winner ? (
        <>
          <ThemedText className="text-center text-[28px] leading-[34px] font-semibold">
            {result.unanimous ? 'C’est un match !' : 'Votre choix'}
          </ThemedText>
          <Pressable
            className="w-3/5 active:opacity-80"
            onPress={() =>
              router.push({
                pathname: '/title/[mediaType]/[id]',
                params: { mediaType: winner.mediaType, id: String(winner.tmdbId) },
              })
            }>
            <Poster path={winner.posterPath} title={winner.title} size="w500" />
          </Pressable>
          <View className="items-center gap-1">
            <ThemedText type="subtitle" className="text-center">
              {winner.title}
            </ThemedText>
            {winner.pitch && (
              <ThemedText type="small" themeColor="textSecondary" className="text-center">
                {winner.pitch}
              </ThemedText>
            )}
            <ThemedText type="small" themeColor="textSecondary">
              {result.unanimous
                ? 'Tout le monde a dit oui.'
                : `${result.ranking[0]?.likes ?? 0}/${room.members.length} ont dit oui.`}
            </ThemedText>
          </View>
        </>
      ) : (
        <ThemedText className="text-center text-[24px] leading-[30px] font-semibold">
          Personne n&apos;a accroché… On relance avec une autre humeur ?
        </ThemedText>
      )}

      {result && result.ranking.length > 1 && (
        <View className="w-full gap-2">
          <ThemedText type="smallBold">Le classement</ThemedText>
          {result.ranking.map(({ card, likes }, index) => (
            <View key={cardKey(card)} className="flex-row items-center gap-3">
              <Poster path={card.posterPath} title={card.title} size="w185" className="w-12 rounded-2xl" />
              <ThemedText type="small" className="flex-1" numberOfLines={1}>
                {index + 1}. {card.title}
              </ThemedText>
              <ThemedText type="smallBold">
                {likes} vote{likes > 1 ? 's' : ''}
              </ThemedText>
            </View>
          ))}
        </View>
      )}

      <View className="w-full gap-2">
        {winner && (
          <Button
            title="Voir la fiche"
            onPress={() =>
              router.push({
                pathname: '/title/[mediaType]/[id]',
                params: { mediaType: winner.mediaType, id: String(winner.tmdbId) },
              })
            }
          />
        )}
        {isHost ? (
          <Button title="Encore un tour" variant="outline" onPress={() => group.send({ type: 'again' })} />
        ) : (
          <ThemedText type="small" themeColor="textSecondary" className="text-center">
            L&apos;hôte peut relancer un tour.
          </ThemedText>
        )}
      </View>
    </ScrollView>
      {celebrating && winner && result && (
        <MatchOverlay
          winner={winner}
          unanimous={result.unanimous}
          members={room.members}
          onDismiss={() => setCelebrating(false)}
          onOpen={openWinner}
        />
      )}
    </View>
  );
}
