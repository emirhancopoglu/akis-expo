import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import { settings } from '../settings';

// GDD: short vibration on every decision, double vibration on a wrong one.
// Haptics are not available on web; calls become no-ops there.
const enabled = () => Platform.OS !== 'web' && settings().haptics;

export function tapDecision() {
  if (!enabled()) return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

export function wrongDecision() {
  if (!enabled()) return;
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
}
