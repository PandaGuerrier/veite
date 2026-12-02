import { useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/features/auth/providers/auth-provider';
import { useTheme } from '@/hooks/use-theme';
import { cn } from '@/lib/cn';
import { errorMessage } from '@/lib/error-message';
import { haptics } from '@/lib/haptics';

import { moviesApi, type LibraryList, type LibraryStatus, type MediaType } from '../api/movies-api';
import { ListNameDialog } from '../components/list-name-dialog';

/**
 * The lists sheet of a title (floating button of its page, next to Share): every list of the
 * tab it sits in, ticked when it's in it. A tap files it in or takes it out, saved right away;
 * the title page reloads its entry when the sheet closes.
 */
export default function FileInListsScreen() {
  const params = useLocalSearchParams<{
    mediaType: MediaType;
    id: string;
    status: LibraryStatus;
    listIds?: string;
    name?: string;
  }>();
  const mediaType: MediaType = params.mediaType === 'tv' ? 'tv' : 'movie';
  const status: LibraryStatus = params.status === 'watchlist' ? 'watchlist' : 'watched';
  const { token } = useAuth();
  const theme = useTheme();
  const [lists, setLists] = useState<LibraryList[] | null>(null);
  const [selected, setSelected] = useState<string[]>(params.listIds ? params.listIds.split(',') : []);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!token) return;
    moviesApi
      .lists(token, status)
      .then(({ data }) => setLists(data))
      .catch(() => setLists([]));
  }, [token, status]);

  const fileIn = async (listIds: string[]) => {
    if (!token) return;
    const previous = selected;
    setSelected(listIds);
    try {
      await moviesApi.fileInLists(token, mediaType, Number(params.id), listIds);
    } catch (e) {
      haptics.error();
      setSelected(previous);
      Alert.alert(errorMessage(e));
    }
  };

  const toggle = (listId: string) => {
    haptics.selection();
    fileIn(selected.includes(listId) ? selected.filter((id) => id !== listId) : [...selected, listId]);
  };

  const createList = async (name: string) => {
    if (!token) return;
    const { data } = await moviesApi.createList(token, { status, name });
    setLists((current) => [...(current ?? []), data]);
    await fileIn([...selected, data.id]);
  };

  return (
    // No flex-1: a fitToContents form sheet sizes itself from this view.
    <ThemedView className="gap-5 pt-6 pb-10">
      <View className="gap-1 px-6">
        <ThemedText className="text-[24px] leading-[30px] font-semibold">
          {status === 'watched' ? 'Ranger dans mes listes' : 'Ranger dans mes listes à voir'}
        </ThemedText>
        {params.name ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {params.name}
          </ThemedText>
        ) : null}
      </View>

      {lists === null ? (
        <ActivityIndicator color={theme.text} className="h-24" />
      ) : (
        <ScrollView style={{ maxHeight: 360 }} contentContainerClassName="gap-2 px-6">
          {lists.length === 0 && (
            <ThemedText type="small" themeColor="textSecondary">
              Pas encore de liste. Crée-en une pour ranger tes films à ta façon.
            </ThemedText>
          )}
          {lists.map((list) => {
            const active = selected.includes(list.id);
            return (
              <Pressable
                key={list.id}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: active }}
                onPress={() => toggle(list.id)}
                className="flex-row items-center gap-3 rounded-2xl bg-background-element p-4 active:opacity-70">
                <SymbolView
                  name={{ ios: 'folder', android: 'folder', web: 'folder' }}
                  size={18}
                  tintColor={theme.textSecondary}
                />
                <ThemedText className="flex-1" numberOfLines={1}>
                  {list.name}
                </ThemedText>
                <View
                  className={cn(
                    'size-6 items-center justify-center rounded-full border-2',
                    active ? 'border-text bg-text' : 'border-background-selected'
                  )}>
                  {active && (
                    <SymbolView
                      name={{ ios: 'checkmark', android: 'check', web: 'check' }}
                      size={11}
                      weight="bold"
                      tintColor={theme.background}
                    />
                  )}
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      <Pressable
        onPress={() => setCreating(true)}
        className="mx-6 flex-row items-center gap-3 rounded-2xl border border-background-selected p-4 active:opacity-70">
        <SymbolView name={{ ios: 'folder.badge.plus', android: 'create_new_folder', web: 'create_new_folder' }} size={18} tintColor={theme.text} />
        <ThemedText type="smallBold">Nouvelle liste</ThemedText>
      </Pressable>

      <ListNameDialog visible={creating} title="Nouvelle liste" onSubmit={createList} onClose={() => setCreating(false)} />
    </ThemedView>
  );
}
