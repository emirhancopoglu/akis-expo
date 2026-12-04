import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '../theme';

export function TopBar({ left, right }: { left: string; right: string }) {
  return (
    <View style={styles.topBar}>
      <Text style={styles.caption}>{left}</Text>
      <Text style={styles.caption}>{right}</Text>
    </View>
  );
}

export function PrimaryButton({ label, onPress, tone = 'warm' }: { label: string; onPress: () => void; tone?: 'warm' | 'navy' }) {
  const navy = tone === 'navy';
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.primary,
        navy && { backgroundColor: colors.line },
        pressed && { transform: [{ translateX: 2 }, { translateY: 2 }], shadowOffset: { width: 2, height: 2 } },
      ]}
    >
      <Text style={[styles.primaryText, navy && { color: colors.paper }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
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
  caption: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted, letterSpacing: 1 },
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
