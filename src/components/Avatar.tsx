import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '../theme';

// Placeholder avatar until pixel portraits are drawn: a coloured square with an initial.
export default function Avatar({ name, color, size = 36 }: { name: string; color: string; size?: number }) {
  return (
    <View style={[styles.box, { width: size, height: size, backgroundColor: color }]}>
      <Text style={[styles.letter, { fontSize: size * 0.5 }]}>{name.charAt(0).toLocaleUpperCase('tr-TR')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 2, borderColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  letter: { fontFamily: fonts.bold, color: colors.paper },
});
