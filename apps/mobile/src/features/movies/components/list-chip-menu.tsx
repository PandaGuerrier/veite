import { Alert } from 'react-native';

import { haptics } from '@/lib/haptics';

import type { ListChipMenuProps } from './list-chip-menu.types';

/** Outside iOS: a long press on the chip asks what to do with the list in an alert. */
export function ListChipMenu({ title, onRename, onDelete, children }: ListChipMenuProps) {
  return children(() => {
    haptics.medium();
    Alert.alert(title, undefined, [
      { text: 'Renommer', onPress: onRename },
      { text: 'Supprimer la liste', style: 'destructive', onPress: onDelete },
      { text: 'Annuler', style: 'cancel' },
    ]);
  });
}
