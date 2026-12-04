import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

// GDD: short vibration on every decision, double vibration on a wrong one.
// Haptics are not available on web; calls become no-ops there.
const enabled = Platform.OS !== 'web';

export function tapDecision() {
  if (!enabled) return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

export function wrongDecision() {
  if (!enabled) return;
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
}
