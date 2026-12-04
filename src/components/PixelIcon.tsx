import Svg, { Rect } from 'react-native-svg';

// Hand-drawn 7x7 pixel icons, so the UI never falls back to font glyphs or emoji.
const patterns = {
  left: ['...#...', '..##...', '.######', '#######', '.######', '..##...', '...#...'],
  right: ['...#...', '...##..', '######.', '#######', '######.', '...##..', '...#...'],
  up: ['...#...', '..###..', '.#####.', '#######', '..###..', '..###..', '..###..'],
  down: ['..###..', '..###..', '..###..', '#######', '.#####.', '..###..', '...#...'],
  skip: ['#..#...', '##.##..', '#######', '#######', '#######', '##.##..', '#..#...'],
  pause: ['##...##', '##...##', '##...##', '##...##', '##...##', '##...##', '##...##'],
  eye: ['.......', '..###..', '.#...#.', '#..#..#', '.#...#.', '..###..', '.......'],
  hold: ['..#....', '..#....', '..####.', '#.#####', '#######', '.######', '..####.'],
} as const;

export type IconName = keyof typeof patterns;

export default function PixelIcon({ name, size = 14, color }: { name: IconName; size?: number; color: string }) {
  const rows = patterns[name];
  const cells: { x: number; y: number }[] = [];
  rows.forEach((row, y) => [...row].forEach((c, x) => c === '#' && cells.push({ x, y })));
  return (
    <Svg width={size} height={size} viewBox="0 0 7 7">
      {cells.map(({ x, y }) => (
        <Rect key={`${x}-${y}`} x={x} y={y} width={1.02} height={1.02} fill={color} />
      ))}
    </Svg>
  );
}
