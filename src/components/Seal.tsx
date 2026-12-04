import { StyleSheet, Text, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';

import { colors, fonts } from '../theme';

/** Grid cells across the seal; each cell is one chunky pixel. */
const N = 31;
const C = (N - 1) / 2;
const INK = colors.dangerDeep;

// The ministry building, drawn in the middle of the seal.
const BUILDING = ['..#..', '.###.', '#####', '#.#.#', '#####'];

/** Cheap fixed noise, so the same pixels are missing every time, like a worn rubber stamp. */
const worn = (x: number, y: number) => ((x * 73856093) ^ (y * 19349663)) % 11 === 0;

function cells() {
  const out: { x: number; y: number }[] = [];
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const d = Math.hypot(x - C, y - C);
      const ring = (d >= 13.6 && d <= 15) || (d >= 11.2 && d <= 11.9);
      if (ring && !worn(x, y)) out.push({ x, y });
    }
  }
  // Two small dots on the sides, between the rings, as on real seals.
  for (const x of [2, N - 3]) out.push({ x, y: C });
  const bx = C - 2;
  const by = 5;
  // The building above the band, and its mirror image below it.
  BUILDING.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c !== '#') return;
      out.push({ x: bx + x, y: by + y });
      out.push({ x: bx + x, y: N - 1 - by - y });
    }),
  );
  return out;
}

const CELLS = cells();

// A round, official ministry seal stamped on the bulletin: double ring, the building
// mirrored above and below, and a band across the middle with the verdict.
export default function Seal({ size = 80, label = 'ONAYLANDI' }: { size?: number; label?: string }) {
  const px = size / N;
  return (
    <View style={[styles.root, { width: size, height: size }]} accessibilityLabel={`Huzur Bakanlığı mührü: ${label}`}>
      <Svg width={size} height={size} viewBox={`0 0 ${N} ${N}`}>
        {CELLS.map(({ x, y }) => (
          <Rect key={`${x}-${y}`} x={x} y={y} width={1.02} height={1.02} fill={INK} />
        ))}
      </Svg>
      <View style={[styles.middle, { left: -px * 2, right: -px * 2 }]}>
        <View style={styles.band}>
          <Text style={styles.label}>{label}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { transform: [{ rotate: '-12deg' }], opacity: 0.88 },
  middle: { position: 'absolute', top: 0, bottom: 0, justifyContent: 'center' },
  band: {
    borderTopWidth: 3,
    borderBottomWidth: 3,
    borderColor: INK,
    backgroundColor: colors.paper,
    paddingVertical: 1,
  },
  label: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 1.5, color: INK, textAlign: 'center' },
});
