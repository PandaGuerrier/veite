import { useEffect, useMemo, useState } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';

type ListNameDialogProps = {
  visible: boolean;
  title: string;
  initialName?: string;
  submitLabel?: string;
  onSubmit: (name: string) => Promise<void>;
  onClose: () => void;
};

/**
 * Asks for a list name, to make a list or rename one, in a bottom sheet: slides up over a
 * dimmed page, closed by a tap outside or a swipe down.
 */
export function ListNameDialog({
  visible,
  title,
  initialName = '',
  submitLabel = 'Créer',
  onSubmit,
  onClose,
}: ListNameDialogProps) {
  const [name, setName] = useState(initialName);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setName(initialName);
      setError(null);
    }
  }, [visible, initialName]);

  const submit = async () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setSaving(true);
    try {
      await onSubmit(trimmed);
      onClose();
    } catch {
      setError("Impossible d'enregistrer la liste, réessaie.");
    } finally {
      setSaving(false);
    }
  };

  const insets = useSafeAreaInsets();
  // Kept mounted while it slides out, then unmounted.
  const [mounted, setMounted] = useState(visible);
  if (visible && !mounted) setMounted(true);
  const [progress] = useState(() => new Animated.Value(0));
  const [drag] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (visible) {
      drag.setValue(0);
      Animated.spring(progress, {
        toValue: 1,
        useNativeDriver: true,
        bounciness: 0,
        speed: 16,
      }).start();
    } else {
      Animated.timing(progress, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start(() => setMounted(false));
    }
  }, [visible, progress, drag]);

  const swipe = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx),
        onPanResponderMove: (_, g) => drag.setValue(Math.max(0, g.dy)),
        onPanResponderRelease: (_, g) => {
          if (g.dy > 80 || g.vy > 1) onClose();
          else
            Animated.spring(drag, {
              toValue: 0,
              useNativeDriver: true,
              bounciness: 0,
            }).start();
        },
      }),
    [drag, onClose],
  );

  const translateY = Animated.add(progress.interpolate({ inputRange: [0, 1], outputRange: [420, 0] }), drag);

  return (
    <Modal visible={mounted} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0, 0, 0, 0.6)', opacity: progress }]}>
        <Pressable className="flex-1" onPress={onClose} accessibilityLabel="Fermer" />
      </Animated.View>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 justify-end"
        pointerEvents="box-none">
        <Animated.View
          {...swipe.panHandlers}
          className="gap-4 rounded-t-[28px] bg-background-element px-6 pt-2"
          style={{
            paddingBottom: Math.max(insets.bottom, 16) + 8,
            transform: [{ translateY }],
          }}>
          <View className="items-center pb-1">
            <View className="h-[5px] w-10 rounded-full bg-background-selected" />
          </View>
          <ThemedText type="subtitle" className="text-[22px] leading-[28px]">
            {title}
          </ThemedText>
          <TextField
            autoFocus
            value={name}
            onChangeText={setName}
            placeholder="adoré, pas aimé, à revoir…"
            maxLength={40}
            returnKeyType="done"
            onSubmitEditing={submit}
            error={error}
            className="bg-background"
          />
          <Button title={submitLabel} loading={saving} disabled={!name.trim()} onPress={submit} />
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
