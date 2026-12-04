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
    // The bottom border sits below the picture instead of covering its last rows.
    <View style={[styles.box, { height: height + BORDER }]}>
      {source ? (
        <Image
          source={source}
          // An explicit size: on web the image otherwise keeps its natural width and sits off-centre.
          style={styles.image}
          resizeMode="cover"
          accessibilityLabel={label}
        />
      ) : null}
    </View>
  );
}

const BORDER = 4;

const styles = StyleSheet.create({
  image: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  box: {
    width: '100%',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.night,
    borderBottomWidth: BORDER,
    borderBottomColor: colors.line,
  },
});
