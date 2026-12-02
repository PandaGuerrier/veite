import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { Pressable, ScrollView } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { cn } from '@/lib/cn';
import { haptics } from '@/lib/haptics';

import type { LibraryList } from '../api/movies-api';
import { ListChipMenu } from './list-chip-menu';

type ListChipsProps = {
  lists: LibraryList[];
  /** The active lists: one (or null for "Tous") in the library, any number on a title. */
  selected: string | null | string[];
  onSelect: (id: string | null) => void;
  onCreate: () => void;
  /** Shows a first chip for every title, whatever its list. */
  allLabel?: string;
  /** Long press on a list chip: a menu to rename or delete it. */
  onRename?: (list: LibraryList) => void;
  onDelete?: (list: LibraryList) => void;
  /** Bleeds to the screen edges inside a padded container. */
  inset?: number;
};

const CHIP_PRESS_ROOM = 10;
// Checked once: the native API doesn't change while the app runs.
const LIQUID_GLASS = isLiquidGlassAvailable();

function Chip({
  label,
  active,
  onPress,
  onLongPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  onLongPress?: () => void;
}) {
  const text = (
    <ThemedText type="small" themeColor={active ? 'background' : 'text'} numberOfLines={1}>
      {label}
    </ThemedText>
  );
  // Unselected chips are glass, so the posters show through them once the row sticks on top.
  const glass = !active && LIQUID_GLASS;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={() => {
        haptics.light();
        onPress();
      }}
      onLongPress={onLongPress}
      className={cn(
        'rounded-full',
        !glass && 'border px-4 py-2',
        !glass && (active ? 'border-text bg-text' : 'border-background-selected bg-background/70'),
      )}>
      {glass ? (
        // GlassView takes no className (not wired to NativeWind): plain style only.
        <GlassView style={{ borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8, overflow: 'hidden' }}>
          {text}
        </GlassView>
      ) : (
        text
      )}
    </Pressable>
  );
}

/** The user's lists of one tab, as a row of chips, with a last one to make a new list. */
export function ListChips({
  lists,
  selected,
  onSelect,
  onCreate,
  allLabel,
  onRename,
  onDelete,
  inset = 0,
}: ListChipsProps) {
  const isActive = (id: string) => (Array.isArray(selected) ? selected.includes(id) : selected === id);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      // Vertical room inside the scroll view (cancelled by the negative margin): a chip grows when
      // pressed for its native menu, and the scroll view clips whatever passes its edges.
      style={{ marginHorizontal: -inset, marginVertical: -CHIP_PRESS_ROOM }}
      contentContainerClassName="gap-2"
      contentContainerStyle={{ paddingHorizontal: inset, paddingVertical: CHIP_PRESS_ROOM }}>
      {allLabel !== undefined && <Chip label={allLabel} active={selected === null} onPress={() => onSelect(null)} />}
      {lists.map((list) => {
        const chip = (onLongPress?: () => void) => (
          <Chip
            key={list.id}
            label={allLabel !== undefined && list.count > 0 ? `${list.name} · ${list.count}` : list.name}
            active={isActive(list.id)}
            onPress={() => onSelect(list.id)}
            onLongPress={onLongPress}
          />
        );
        return onRename && onDelete ? (
          <ListChipMenu key={list.id} title={list.name} onRename={() => onRename(list)} onDelete={() => onDelete(list)}>
            {chip}
          </ListChipMenu>
        ) : (
          chip()
        );
      })}
      <Chip label="+ Nouvelle liste" active={false} onPress={onCreate} />
    </ScrollView>
  );
}
