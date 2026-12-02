import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, View } from 'react-native';

import { SafeAreaView } from '@/components/safe-area-view';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { useAuth } from '@/features/auth/providers/auth-provider';
import { friendsApi, type FriendRef } from '@/features/friends/api/friends-api';
import { cn } from '@/lib/cn';
import { errorMessage } from '@/lib/error-message';
import { haptics } from '@/lib/haptics';

import type { Room } from '../api/group-api';
import { MemberAvatar } from './member-avatar';

type Props = {
  visible: boolean;
  room: Room;
  onClose: () => void;
  onInvite: (friendIds: string[]) => void;
};

/** Picks friends to invite: each one gets a push that opens the room. */
export function InviteFriendsSheet({ visible, room, onClose, onInvite }: Props) {
  const { token } = useAuth();
  const [friends, setFriends] = useState<FriendRef[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<string[]>([]);

  useEffect(() => {
    if (!visible || !token) return;
    setPicked([]);
    setQuery('');
    friendsApi
      .overview(token)
      .then(({ data }) => setFriends(data.friends))
      .catch((e) => setError(errorMessage(e)));
  }, [visible, token]);

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase().replace(/^@/, '');
    return (friends ?? []).filter(
      (friend) =>
        !needle ||
        friend.name.toLowerCase().includes(needle) ||
        friend.username?.toLowerCase().includes(needle)
    );
  }, [friends, query]);

  const members = new Set(room.members.map((member) => member.id));
  const invited = new Set(room.invited);
  const seatsLeft = room.maxMembers - room.members.length;

  const toggle = (id: string) => {
    haptics.selection();
    setPicked((current) =>
      current.includes(id)
        ? current.filter((entry) => entry !== id)
        : current.length < seatsLeft
          ? [...current, id]
          : current
    );
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <ThemedView className="flex-1">
        <SafeAreaView edges={['bottom']} className="flex-1">
          <View className="flex-row items-center justify-between px-6 pb-2 pt-5">
            <ThemedText className="text-[22px] leading-[28px] font-semibold">Inviter des amis</ThemedText>
            <Button title="Fermer" variant="ghost" size="sm" onPress={onClose} />
          </View>

          <View className="px-6 pb-3">
            <TextField
              placeholder="Chercher un ami"
              value={query}
              onChangeText={setQuery}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          {friends === null && !error ? (
            <View className="flex-1 items-center justify-center">
              <ActivityIndicator />
            </View>
          ) : (
            <ScrollView contentContainerClassName="gap-1 px-4 pb-4" keyboardShouldPersistTaps="handled">
              {error && (
                <ThemedText type="small" themeColor="danger" className="px-2">
                  {error}
                </ThemedText>
              )}
              {friends?.length === 0 && (
                <ThemedText type="small" themeColor="textSecondary" className="px-2 py-6 text-center">
                  Tu n&apos;as pas encore d&apos;amis sur Moviess. Ajoute-les depuis l&apos;onglet Amis, ou partage le
                  code du groupe.
                </ThemedText>
              )}
              {shown.map((friend) => {
                const inRoom = members.has(friend.id);
                const already = invited.has(friend.id);
                const selected = picked.includes(friend.id);
                const disabled = inRoom || already;
                return (
                  <Pressable
                    key={friend.id}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: selected || disabled, disabled }}
                    disabled={disabled}
                    onPress={() => toggle(friend.id)}
                    className={cn(
                      'flex-row items-center gap-3 rounded-full px-2 py-2 active:opacity-70',
                      selected && 'bg-background-element'
                    )}>
                    <MemberAvatar
                      member={{ ...friend, host: false, connected: true, moods: [], ready: false, answered: 0 }}
                    />
                    <View className="flex-1">
                      <ThemedText type="smallBold">{friend.name}</ThemedText>
                      {friend.username && (
                        <ThemedText type="small" themeColor="textSecondary">
                          @{friend.username}
                        </ThemedText>
                      )}
                    </View>
                    <ThemedText type="small" themeColor={disabled ? 'textSecondary' : 'text'}>
                      {inRoom ? 'Dans le groupe' : already ? 'Invité ✓' : selected ? '✓' : ''}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}

          <View className="px-6 pt-2">
            <Button
              title={picked.length ? `Inviter (${picked.length})` : 'Choisis des amis'}
              disabled={picked.length === 0}
              onPress={() => {
                haptics.success();
                onInvite(picked);
                onClose();
              }}
            />
          </View>
        </SafeAreaView>
      </ThemedView>
    </Modal>
  );
}
