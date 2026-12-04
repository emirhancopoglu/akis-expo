import Svg, { Rect } from 'react-native-svg';

import { colors } from '../theme';

// Night scene from the day-end mockup: a rainy window and a small lamp, drawn on a 65x20 pixel grid.
// The player only ever sees the room through this strip (GDD: "Atmosfer").
const drops: [number, number][] = [
  [23, 4], [27, 8], [30, 5], [35, 9], [39, 4], [42, 11], [24, 12],
];

export default function RainWindow({ height = 84, lamp = true }: { height?: number; lamp?: boolean }) {
  return (
    <Svg
      width="100%"
      height={height}
      viewBox="0 0 65 20"
      preserveAspectRatio="xMidYMid slice"
      accessibilityLabel="Gece, yağmurlu pencerenin önünde yanan küçük bir lamba"
    >
      <Rect width="65" height="20" fill={colors.night} />
      <Rect x="20" y="2" width="25" height="14" fill={colors.line} />
      <Rect x="21" y="3" width="11" height="12" fill="#1a2036" />
      <Rect x="33" y="3" width="11" height="12" fill="#1a2036" />
      {drops.map(([x, y]) => (
        <Rect key={`${x}-${y}`} x={x} y={y} width="1" height="2" fill="#6a7290" />
      ))}
      <Rect x="0" y="16" width="65" height="4" fill="#3a2a20" />
      {lamp ? (
        <>
          <Rect x="50" y="12" width="5" height="1" fill={colors.warm} />
          <Rect x="51" y="11" width="3" height="1" fill={colors.warm} />
          <Rect x="52" y="13" width="1" height="3" fill={colors.muted} />
          <Rect x="47" y="10" width="11" height="1" fill={colors.warm} fillOpacity={0.25} />
          <Rect x="46" y="11" width="13" height="5" fill={colors.warm} fillOpacity={0.12} />
        </>
      ) : null}
      <Rect x="8" y="13" width="6" height="3" fill={colors.bg} />
      <Rect x="9" y="11" width="4" height="2" fill={colors.paper} />
    </Svg>
  );
}
