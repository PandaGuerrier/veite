import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

// Screens call these intents instead of expo-haptics, so the feel stays consistent and web stays silent.
const enabled = Platform.OS !== 'web';

function run(feedback: () => Promise<void>) {
  if (enabled) feedback().catch(() => {});
}

export const haptics = {
  /** A value changed under the finger: snapping onto a mood, a star, a tab. */
  selection: () => run(() => Haptics.selectionAsync()),
  light: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  medium: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  success: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  warning: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
  error: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
};
