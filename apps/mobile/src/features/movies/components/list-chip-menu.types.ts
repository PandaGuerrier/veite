import type { ReactElement } from 'react';

export type ListChipMenuProps = {
  /** The list's name, shown on top of the menu. */
  title: string;
  onRename: () => void;
  onDelete: () => void;
  /** The chip, given the long press handler it needs (none on iOS: the native menu opens it). */
  children: (onLongPress: (() => void) | undefined) => ReactElement;
};
