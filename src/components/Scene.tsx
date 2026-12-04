import { Image, StyleSheet, View } from 'react-native';

import { images } from '../data/images';
import { colors } from '../theme';

type Props = {
  /** Key into src/data/images.ts, e.g. "S-01". */
  name: string;
  height: number;
  label?: string;
};

// A full-width illustration strip: intro pages, the night room, endings.
export default function Scene({ name, height, label }: Props) {
  const source = images[name];
  return (
    <View style={[styles.box, { height }]}>
      {source ? (
        <Image
          source={source}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
          accessibilityLabel={label}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    width: '100%',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.night,
    borderBottomWidth: 4,
    borderBottomColor: colors.line,
  },
});
