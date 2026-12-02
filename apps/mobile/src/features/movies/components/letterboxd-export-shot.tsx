import { useEffect, useState } from 'react';
import { type LayoutRectangle, Text, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { ACCENT } from '@/constants/theme';

/** Letterboxd's palette for its Settings › Data section. */
const LB = {
  card: '#14181C',
  muted: '#99AABB',
  divider: '#2C3440',
  button: '#445566',
  buttonText: '#DDEEFF',
} as const;

/** Space between the export button and the pulsing ring around it. */
const RING_GAP = 4;

function LbButton({ label, onLayout }: { label: string; onLayout?: (layout: LayoutRectangle) => void }) {
  return (
    <View
      onLayout={onLayout ? (e) => onLayout(e.nativeEvent.layout) : undefined}
      style={{ alignSelf: 'flex-start', backgroundColor: LB.button, borderRadius: 4, paddingHorizontal: 14, paddingVertical: 9 }}>
      <Text style={{ color: LB.buttonText, fontSize: 12, fontWeight: '700', letterSpacing: 1.5 }}>{label}</Text>
    </View>
  );
}

/** A drawn copy of Letterboxd's "Account Data" section, its export button ringed by a pulsing violet outline. */
export function LetterboxdExportShot() {
  const reducedMotion = useReducedMotion();
  const pulse = useSharedValue(0);
  const [exportBox, setExportBox] = useState<LayoutRectangle | null>(null);

  useEffect(() => {
    if (reducedMotion) return;
    pulse.value = withRepeat(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) }), -1, true);
    return () => cancelAnimation(pulse);
  }, [pulse, reducedMotion]);

  const ringStyle = useAnimatedStyle(() => ({
    opacity: 1 - pulse.value * 0.45,
    transform: [{ scale: 1 + pulse.value * 0.06 }],
  }));

  return (
    <View
      accessible
      accessibilityLabel="Dans Letterboxd, le bouton « Export your data » de la section Account Data"
      style={{ width: '100%', backgroundColor: LB.card, borderRadius: 16, padding: 20 }}>
      <Text style={{ color: LB.muted, fontSize: 26, fontWeight: '300' }}>Account Data</Text>
      <View style={{ height: 1, backgroundColor: LB.divider, marginTop: 10, marginBottom: 14 }} />
      <Text style={{ color: LB.muted, fontSize: 15, lineHeight: 21, marginBottom: 16 }}>
        Import data to your account, or export your account in CSV format:
      </Text>

      <View style={{ gap: 10 }}>
        <LbButton label="IMPORT YOUR DATA" />
        {/* The export row: its layout box is measured so the ring and label hug the button. */}
        <View>
          <LbButton label="EXPORT YOUR DATA" onLayout={setExportBox} />
          {exportBox && (
            <>
              <Animated.View
                pointerEvents="none"
                style={[
                  {
                    position: 'absolute',
                    left: exportBox.x - RING_GAP,
                    top: exportBox.y - RING_GAP,
                    width: exportBox.width + RING_GAP * 2,
                    height: exportBox.height + RING_GAP * 2,
                    borderRadius: 8,
                    borderWidth: 2.5,
                    borderColor: ACCENT.glowCore,
                    boxShadow: `0 0 12px ${ACCENT.solid}`,
                  },
                  ringStyle,
                ]}
              />
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  left: exportBox.x + exportBox.width + RING_GAP + 10,
                  top: exportBox.y,
                  height: exportBox.height,
                  justifyContent: 'center',
                }}>
                <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: ACCENT.solid }}>
                  <Text style={{ color: '#fff', fontSize: 13, fontWeight: '700' }}>← Touche ici</Text>
                </View>
              </View>
            </>
          )}
        </View>
      </View>
    </View>
  );
}
