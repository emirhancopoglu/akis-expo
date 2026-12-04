import { Pressable, StyleSheet, Text, View } from 'react-native';

import { body, colors, fonts } from '../theme';

export function TopBar({ left, right }: { left: string; right: string }) {
  return (
    <View style={styles.topBar}>
      <Text style={styles.caption}>{left}</Text>
      <Text style={styles.caption}>{right}</Text>
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  tone = 'warm',
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  tone?: 'warm' | 'navy';
  disabled?: boolean;
}) {
  const navy = tone === 'navy';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.primary,
        navy && { backgroundColor: colors.line },
        disabled && { opacity: 0.4 },
        pressed && { transform: [{ translateX: 2 }, { translateY: 2 }], shadowOffset: { width: 2, height: 2 } },
      ]}
    >
      <Text style={[styles.primaryText, navy && { color: colors.paper }]}>{label}</Text>
    </Pressable>
  );
}

/** Quiet outlined button for side actions such as opening the diary. */
export function SecondaryButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.secondary, pressed && { opacity: 0.6 }]}>
      <Text style={styles.secondaryText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  secondary: { height: 44, borderWidth: 3, borderColor: colors.lineSoft, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { fontFamily: fonts.semibold, fontSize: 13, letterSpacing: 2, color: colors.muted },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,
    backgroundColor: colors.night,
    borderBottomWidth: 4,
    borderBottomColor: colors.line,
  },
  caption: { fontFamily: fonts.regular, fontSize: body(12), color: colors.muted, letterSpacing: 1 },
  primary: {
    height: 56,
    backgroundColor: colors.warm,
    borderWidth: 4,
    borderColor: colors.night,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.night,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  primaryText: { fontFamily: fonts.bold, fontSize: 17, letterSpacing: 2, color: colors.bg },
});
