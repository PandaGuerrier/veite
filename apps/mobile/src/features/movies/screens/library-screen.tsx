import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Animated, RefreshControl, ScrollView, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { SafeAreaView } from '@/components/safe-area-view';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useAuth } from '@/features/auth/providers/auth-provider';
import { useTheme } from '@/hooks/use-theme';
import { errorMessage } from '@/lib/error-message';
import { haptics } from '@/lib/haptics';

import {
  moviesApi,
  type LibraryEntry,
  type LibraryList,
  type LibraryStatus,
  type SimilarGroup,
} from '../api/movies-api';
import { ListChips } from '../components/list-chips';
import { ListNameDialog } from '../components/list-name-dialog';
import { TitleRow } from '../components/title-row';
import { TitleTile } from '../components/title-tile';

/** The grid's top padding (pt-4): the header starts this far down the scroll content. */
const LIST_TOP_PADDING = 16;
/** Room between the top of the screen and the stuck chips. */
const STUCK_GAP = 8;

export default function LibraryScreen() {
  const { token } = useAuth();
  const [tab, setTab] = useState<LibraryStatus | 'similar'>('watched');
  const status: LibraryStatus = tab === 'similar' ? 'watched' : tab;
  const [groups, setGroups] = useState<SimilarGroup[] | null>(null);
  const [entries, setEntries] = useState<LibraryEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [lists, setLists] = useState<LibraryList[]>([]);
  // null is "Tous": every title of the tab, filed or not.
  const [listId, setListId] = useState<string | null>(null);
  // A new list ('new') or the list being renamed.
  const [naming, setNaming] = useState<'new' | LibraryList | null>(null);
  const theme = useTheme();
  // The list chips stick to the top once scrolled up to it: their offset in the list, measured.
  const [scrollY] = useState(() => new Animated.Value(0));
  const [chipsTop, setChipsTop] = useState(0);

  const load = useCallback(async () => {
    if (!token) return;
    setError(null);
    try {
      if (tab === 'similar') {
        const { data } = await moviesApi.similar(token);
        setGroups(data);
      } else {
        const [library, userLists] = await Promise.all([
          moviesApi.library(token, { status, listId: listId ?? undefined }),
          moviesApi.lists(token, status),
        ]);
        setEntries(library.data);
        setLists(userLists.data);
        // The list was deleted elsewhere: back to "Tous".
        if (listId && !userLists.data.some((list) => list.id === listId)) setListId(null);
      }
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [token, status, tab, listId]);

  // Reloaded on each visit: the deck and title pages change the library.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  // From a list chip's menu: its titles stay in "Tous" and in the other lists.
  const deleteList = (list: LibraryList) =>
    Alert.alert(`Supprimer « ${list.name} » ?`, 'Les titres restent dans ta bibliothèque et dans tes autres listes.', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          if (!token) return;
          try {
            await moviesApi.deleteList(token, list.id);
            setLists((current) => current.filter((item) => item.id !== list.id));
            if (listId === list.id) {
              setEntries(null);
              setListId(null);
            }
          } catch (e) {
            Alert.alert(errorMessage(e));
          }
        },
      },
    ]);

  const header = (
    <View className="gap-4">
      <ThemedText className="text-[32px] leading-[40px] font-semibold">Ma liste</ThemedText>
      <SegmentedControl
        options={[
          { label: 'Vus', value: 'watched' },
          { label: 'À voir', value: 'watchlist' },
          { label: 'Similaires', value: 'similar' },
        ]}
        value={tab}
        onChange={(value) => {
          setEntries(null);
          setGroups(null);
          setLists([]);
          setListId(null);
          setTab(value);
        }}
      />
      {tab !== 'similar' && (
        <Animated.View
          onLayout={(event) => setChipsTop(event.nativeEvent.layout.y + LIST_TOP_PADDING)}
          style={{
            zIndex: 1,
            // Follows the scroll past its place: stays on top while the grid moves under it.
            transform: [
              {
                translateY: scrollY.interpolate({
                  inputRange: [chipsTop - STUCK_GAP, chipsTop - STUCK_GAP + 1],
                  outputRange: [0, 1],
                  extrapolateLeft: 'clamp',
                }),
              },
            ],
          }}>
          {/* No solid bar: the background fades the posters out under the chips, once stuck. */}
          <Animated.View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: -LIST_TOP_PADDING,
              bottom: -44,
              left: -24,
              right: -24,
              opacity: scrollY.interpolate({
                inputRange: [chipsTop - STUCK_GAP - 1, chipsTop + 16],
                outputRange: [0, 1],
                extrapolate: 'clamp',
              }),
            }}>
            <Svg style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
              <Defs>
                <LinearGradient id="chips-fade" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={theme.background} stopOpacity={1} />
                  <Stop offset="0.55" stopColor={theme.background} stopOpacity={0.85} />
                  <Stop offset="1" stopColor={theme.background} stopOpacity={0} />
                </LinearGradient>
              </Defs>
              <Rect width="100%" height="100%" fill="url(#chips-fade)" />
            </Svg>
          </Animated.View>
          <ListChips
            lists={lists}
            selected={listId}
            allLabel="Tous"
            onSelect={(id) => {
              if (id === listId) return;
              setEntries(null);
              setListId(id);
            }}
            onCreate={() => setNaming('new')}
            onRename={setNaming}
            onDelete={deleteList}
            inset={Spacing.four}
          />
        </Animated.View>
      )}
    </View>
  );

  const dialog = (
    <ListNameDialog
      visible={naming !== null}
      title={naming === 'new' ? 'Nouvelle liste' : 'Renommer la liste'}
      initialName={naming === 'new' || naming === null ? '' : naming.name}
      submitLabel={naming === 'new' ? 'Créer' : 'Renommer'}
      onSubmit={async (name) => {
        if (!token || naming === null) return;
        if (naming === 'new') {
          const { data } = await moviesApi.createList(token, { status, name });
          setLists((current) => [...current, data]);
        } else {
          await moviesApi.renameList(token, naming.id, name);
          setLists((current) => current.map((list) => (list.id === naming.id ? { ...list, name } : list)));
        }
      }}
      onClose={() => setNaming(null)}
    />
  );

  if (tab === 'similar') {
    return (
      <ThemedView className="flex-1">
        <SafeAreaView edges={['top']} className="flex-1">
          <ScrollView
            contentContainerClassName="gap-8 pt-4"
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
            <View className="px-6">{header}</View>
            {groups === null ? (
              error ? null : (
                <ActivityIndicator />
              )
            ) : groups.length === 0 || error ? (
              <ThemedText type="small" themeColor="textSecondary" className="px-6">
                {error ??
                  'Note quelques titres vus (6/10 ou plus) : on te proposera la suite de la saga et des films du même genre.'}
              </ThemedText>
            ) : (
              groups.map((group) => (
                <View key={`${group.source.mediaType}:${group.source.tmdbId}`} className="gap-5">
                  {group.saga && (
                    <TitleRow
                      heading={`La suite : ${group.saga.name}`}
                      subtitle={`Parce que tu as vu ${group.source.title}`}
                      titles={group.saga.titles}
                    />
                  )}
                  <TitleRow
                    heading={`Parce que tu as vu ${group.source.title}`}
                    subtitle="Même genre, même type d'histoire"
                    titles={group.alike}
                  />
                </View>
              ))
            )}
          </ScrollView>
        </SafeAreaView>
      </ThemedView>
    );
  }

  return (
    <ThemedView className="flex-1">
      <SafeAreaView edges={['top']} className="flex-1">
        <Animated.FlatList
          data={entries ?? []}
          onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })}
          scrollEventThrottle={16}
          // Above the grid's cells, so they pass under the stuck chips.
          ListHeaderComponentStyle={{ zIndex: 1 }}
          keyExtractor={(entry) => entry.id}
          numColumns={3}
          columnWrapperClassName="gap-3"
          contentContainerClassName="gap-4 px-6 pt-4"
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
          }
          ListHeaderComponent={header}
          ListEmptyComponent={
            entries === null ? undefined : (
              <ThemedText type="small" themeColor="textSecondary">
                {error ??
                  (listId
                    ? 'Aucun titre dans cette liste. Ouvre un film et choisis « Ranger dans mes listes ».'
                    : status === 'watched'
                      ? "Rien pour l'instant. Marque un titre comme vu pour le retrouver ici."
                      : 'Swipe à droite pour garder des titres à voir.')}
              </ThemedText>
            )
          }
          renderItem={({ item }) => (
            <View className="flex-1" style={{ maxWidth: '33%' }}>
              <TitleTile {...item} />
            </View>
          )}
        />
      </SafeAreaView>
      {dialog}
    </ThemedView>
  );
}
