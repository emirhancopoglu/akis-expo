import { ReactNode, useEffect, useState } from 'react';
import { Animated, Platform } from 'react-native';

import { colors } from '../theme';

/** Fades a screen in from the night colour when it mounts; key it by screen to replay. */
export default function FadeIn({ children, duration = 320 }: { children: ReactNode; duration?: number }) {
  const [opacity] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(opacity, { toValue: 1, duration, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [opacity, duration]);
  return (
    <Animated.View style={{ flex: 1, backgroundColor: colors.night, opacity }}>{children}</Animated.View>
  );
}
