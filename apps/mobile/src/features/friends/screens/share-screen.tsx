import { SymbolView } from 'expo-symbols';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, Share, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { useAuth } from '@/features/auth/providers/auth-provider';
import type { MediaType } from '@/features/movies/api/movies-api';
import { useTheme } from '@/hooks/use-theme';
import { API_URL } from '@/lib/api';
import { cn } from '@/lib/cn';
import { errorMessage } from '@/lib/error-message';
import { haptics } from '@/lib/haptics';

import { friendsApi, type FriendsOverview } from '../api/friends-api';
import { FriendAvatar } from '../components/friend-avatar';

/**
 * The share sheet of a title: friends first (sent in the app, they get a notification),
 * then the iOS share sheet with a link to the title's public page on the website.
 */
export default function ShareScreen() {
  const params = useLocalSearchParams<{ mediaType: MediaType; id: string; name?: string }>();
  const mediaType: MediaType = params.mediaType === 'tv' ? 'tv' : 'movie';
  const { token } = useAuth();
  const theme = useTheme();
  const [friends, setFriends] = useState<FriendsOverview['friends'] | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!token) return;
    friendsApi
      .overview(token)
      .then(({ data }) => setFriends(data.friends))
      .catch(() => setFriends([]));
  }, [token]);

  const toggle = (friendId: string) => {
    haptics.selection();
    setSelected((current) =>
      current.includes(friendId) ? current.filter((id) => id !== friendId) : [...current, friendId],
    );
  };

  const send = async () => {
    if (!token) return;
    setSending(true);
    try {
      await friendsApi.share(token, {
        tmdbId: Number(params.id),
        mediaType,
        recipients: selected,
        message: message.trim() || undefined,
      });
      haptics.success();
      router.back();
    } catch (e) {
      haptics.error();
      Alert.alert(errorMessage(e));
    } finally {
      setSending(false);
    }
  };

  // The title's public page on the website: opens for anyone, with a banner to install the app.
  const shareLink = () => {
    const url = `${API_URL}/titles/${mediaType}/${params.id}`;
    // The bare link, no text: "Copy" must put only the URL on the clipboard. Messages and
    // WhatsApp still preview it from the page's OG tags. Android only shares `message`.
    Share.share(Platform.OS === 'ios' ? { url } : { message: url });
  };

  return (
    // No flex-1 / vertical ScrollView: a fitToContents form sheet sizes itself from this view.
    <ThemedView className="gap-5 pt-6 pb-10">
      <View className="gap-1 px-6">
        <ThemedText className="text-[24px] leading-[30px] font-semibold">Partager</ThemedText>
        {params.name ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {params.name}
          </ThemedText>
        ) : null}
      </View>

      {friends === null ? (
        <ActivityIndicator color={theme.text} className="h-24" />
      ) : friends.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary" className="px-6">
          Ajoute des amis dans l&apos;onglet Amis pour leur envoyer des films directement dans Moviess.
        </ThemedText>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-4 px-6">
          {friends.map((friend) => {
            const active = selected.includes(friend.id);
            return (
              <Pressable key={friend.id} onPress={() => toggle(friend.id)} className="w-[72px] items-center gap-2">
                <View>
                  <View className={cn('rounded-full border-2 p-0.5', active ? 'border-text' : 'border-transparent')}>
                    <FriendAvatar friend={friend} size={60} />
                  </View>
                  {active && (
                    <View className="absolute -right-0.5 -bottom-0.5 size-6 items-center justify-center rounded-full border-2 border-background bg-text">
                      <SymbolView
                        name={{ ios: 'checkmark', android: 'check', web: 'check' }}
                        size={11}
                        weight="bold"
                        tintColor={theme.background}
                      />
                    </View>
                  )}
                </View>
                <ThemedText type="small" numberOfLines={1} className="text-center">
                  {friend.username || friend.name}
                </ThemedText>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      {selected.length > 0 && (
        <View className="gap-3 px-6">
          <TextField
            label="Un petit mot (facultatif)"
            value={message}
            onChangeText={setMessage}
            maxLength={280}
            multiline
          />
          <Button
            title={selected.length > 1 ? `Envoyer à ${selected.length} amis` : 'Envoyer'}
            loading={sending}
            onPress={send}
          />
        </View>
      )}

      <View className="mx-6 h-px bg-background-selected" />

      <Pressable
        onPress={shareLink}
        className="mx-6 flex-row items-center gap-3 rounded-2xl bg-background-element p-4 active:opacity-70">
        <SymbolView
          name={{ ios: 'square.and.arrow.up', android: 'share', web: 'share' }}
          size={20}
          tintColor={theme.text}
        />
        <View className="flex-1">
          <ThemedText type="smallBold">Partager le lien</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Messages, WhatsApp, Instagram…
          </ThemedText>
        </View>
        <SymbolView
          name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
          size={14}
          tintColor={theme.textSecondary}
        />
      </Pressable>
    </ThemedView>
  );
}
