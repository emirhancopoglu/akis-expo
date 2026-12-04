import { Image, StyleSheet, View } from 'react-native';

import { images } from '../data/images';
import { colors } from '../theme';

type Props = {
  /** Key into src/data/images.ts, e.g. "S-01". */
  name: string;
  height: number;
  /** Square icons (the ministry, the crossed-out bubble) sit centred instead of filling the strip. */
  contain?: boolean;
  label?: string;
};

// A full-width illustration strip: intro pages, the night room, endings.
export default function Scene({ name, height, contain, label }: Props) {
  const source = images[name];
  return (
    <View style={[styles.box, { height }]}>
      {source ? (
        <Image
          source={source}
          style={contain ? { width: height, height } : StyleSheet.absoluteFill}
          resizeMode={contain ? 'contain' : 'cover'}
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
