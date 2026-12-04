import { Image, StyleSheet, Text, View } from 'react-native';

import { images } from '../data/images';
import { colors, fonts } from '../theme';

type Props = { name: string; color: string; avatar?: string; size?: number };

// Pixel portrait when one exists, else a coloured square with an initial.
export default function Avatar({ name, color, avatar, size = 36 }: Props) {
  const source = avatar ? images[avatar] : undefined;
  if (source) {
    return <Image source={source} style={[styles.box, { width: size, height: size }]} accessibilityLabel={`${name} profil resmi`} />;
  }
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
