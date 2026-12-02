import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, View } from 'react-native';

import { SafeAreaView } from '@/components/safe-area-view';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { TextField } from '@/components/ui/text-field';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useAuth } from '@/features/auth/providers/auth-provider';
import { Poster } from '@/features/movies/components/poster';
import { TitleTile } from '@/features/movies/components/title-tile';
import { errorMessage } from '@/lib/error-message';
import { haptics } from '@/lib/haptics';

import { friendsApi, type FriendsOverview } from '../api/friends-api';
import { FriendAvatar } from '../components/friend-avatar';

export default function FriendsScreen() {
  const { token } = useAuth();
  const [data, setData] = useState<FriendsOverview | null>(null);
  const [username, setUsername] = useState('');
  const [sending, setSending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const { data } = await friendsApi.overview(token);
      setData(data);
      if (data.unseenShares > 0) await friendsApi.markSeen(token);
    } catch (e) {
      console.warn('Friends not loaded', e);
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const add = async () => {
    if (!token || !username.trim()) return;
    setSending(true);
    try {
      const { data: result } = await friendsApi.request(token, username.trim());
      setUsername('');
      haptics.success();
      Alert.alert(result.status === 'accepted' ? 'Vous êtes maintenant amis.' : 'Demande envoyée.');
      await load();
    } catch (e) {
      haptics.error();
      Alert.alert(errorMessage(e));
    } finally {
      setSending(false);
    }
  };

  const act = async (action: Promise<void>, feedback?: () => void) => {
    feedback?.();
    await action.catch((e) => {
      haptics.error();
      Alert.alert(errorMessage(e));
    });
    await load();
  };

  return (
    <ThemedView className="flex-1">
      <SafeAreaView edges={['top']} className="flex-1">
        <ScrollView
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          contentContainerClassName="gap-6 px-6 pt-4"
          contentContainerStyle={{
            paddingBottom: BottomTabInset + Spacing.four,
          }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={async () => {
                haptics.light();
                setRefreshing(true);
                await load();
                setRefreshing(false);
              }}
            />
          }>
          <ThemedText className="text-[32px] leading-[40px] font-semibold">Amis</ThemedText>

          <Card title="Ajouter un ami" description="Saisis son pseudo Moviess.">
            <TextField
              value={username}
              onChangeText={setUsername}
              placeholder="@pseudo"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="send"
              onSubmitEditing={add}
            />
            <Button title="Envoyer la demande" loading={sending} disabled={!username.trim()} onPress={add} />
          </Card>

          {!!data?.incoming.length && (
            <Card title="Demandes reçues">
              {data.incoming.map((request) => (
                <View key={request.friendshipId} className="flex-row items-center gap-3">
                  <FriendAvatar friend={request} />
                  <ThemedText className="flex-1">{request.name}</ThemedText>
                  <Button
                    title="Accepter"
                    size="sm"
                    onPress={() => token && act(friendsApi.accept(token, request.friendshipId), haptics.success)}
                  />
                  <Button
                    title="Refuser"
                    size="sm"
                    variant="ghost"
                    onPress={() => token && act(friendsApi.remove(token, request.friendshipId))}
                  />
                </View>
              ))}
            </Card>
          )}

          <View className="gap-3">
            <ThemedText type="smallBold">On te recommande</ThemedText>
            {data?.inbox.length ? (
              data.inbox.map((share) => (
                <Pressable
                  key={share.id}
                  className="flex-row gap-3 rounded-[32px] border border-background-selected p-3 active:opacity-70"
                  onPress={() =>
                    router.push({
                      pathname: '/title/[mediaType]/[id]',
                      params: {
                        mediaType: share.mediaType,
                        id: String(share.tmdbId),
                      },
                    })
                  }>
                  <Poster path={share.posterPath} title={share.title} size="w185" className="w-14 rounded-2xl" />
                  <View className="flex-1 gap-1">
                    <View className="flex-row items-center gap-2">
                      <ThemedText type="smallBold" numberOfLines={1} className="shrink">
                        {share.title}
                      </ThemedText>
                      {!share.seen && <Badge label="Nouveau" variant="filled" />}
                    </View>
                    <ThemedText type="small" themeColor="textSecondary">
                      {share.sender.name}
                      {share.rating ? `  ★ ${(share.rating / 2).toLocaleString()}/5` : ''}
                    </ThemedText>
                    {share.message && <ThemedText type="small">« {share.message} »</ThemedText>}
                  </View>
                </Pressable>
              ))
            ) : (
              <ThemedText type="small" themeColor="textSecondary">
                Quand un ami t&apos;envoie un film, il apparaît ici.
              </ThemedText>
            )}
          </View>

          <View className="gap-3">
            <ThemedText type="smallBold">Ce que tes amis ont vu</ThemedText>
            {data?.activity.length ? (
              <View className="flex-row flex-wrap gap-3">
                {data.activity.slice(0, 9).map((item) => (
                  <View key={item.id} style={{ width: '31%' }}>
                    <TitleTile {...item} subtitle={item.friend.name} />
                  </View>
                ))}
              </View>
            ) : (
              <ThemedText type="small" themeColor="textSecondary">
                L&apos;activité de tes amis apparaîtra ici.
              </ThemedText>
            )}
          </View>

          <Card title="Mes amis">
            {data?.friends.length ? (
              data.friends.map((friend) => (
                <View key={friend.friendshipId} className="flex-row items-center gap-3">
                  <FriendAvatar friend={friend} />
                  <ThemedText className="flex-1">{friend.name}</ThemedText>
                  <Button
                    title="Retirer"
                    size="sm"
                    variant="ghost"
                    onPress={() => token && act(friendsApi.remove(token, friend.friendshipId), haptics.warning)}
                  />
                </View>
              ))
            ) : (
              <ThemedText type="small" themeColor="textSecondary">
                Pas encore d&apos;amis. Ajoute-en un avec son pseudo.
              </ThemedText>
            )}
            {data?.outgoing.map((request) => (
              <View key={request.friendshipId} className="flex-row items-center gap-3 opacity-60">
                <FriendAvatar friend={request} />
                <ThemedText className="flex-1">{request.name} (en attente)</ThemedText>
                <Button
                  title="Annuler"
                  size="sm"
                  variant="ghost"
                  onPress={() => token && act(friendsApi.remove(token, request.friendshipId))}
                />
              </View>
            ))}
          </Card>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}
