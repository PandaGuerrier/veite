import { Button, ContextMenu, Host, RNHostView, Section } from '@expo/ui/swift-ui';
import type { ReactElement } from 'react';

import type { ListChipMenuProps } from './list-chip-menu.types';

/**
 * The native iOS menu of a list chip (glass on iOS 26), opened by a long press on the chip
 * itself: rename or delete the list. A tap still selects it.
 */
export function ListChipMenu({ title, onRename, onDelete, children }: ListChipMenuProps) {
  return (
    <Host matchContents>
      <ContextMenu>
        <ContextMenu.Items>
          <Section title={title}>
            <Button label="Renommer" systemImage="pencil" onPress={onRename} />
            <Button label="Supprimer la liste" systemImage="trash" role="destructive" onPress={onDelete} />
          </Section>
        </ContextMenu.Items>
        <ContextMenu.Trigger>
          <RNHostView matchContents>{children(undefined) as ReactElement}</RNHostView>
        </ContextMenu.Trigger>
      </ContextMenu>
    </Host>
  );
}
