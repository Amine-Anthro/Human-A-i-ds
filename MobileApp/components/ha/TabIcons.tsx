// Custom tab-bar glyphs — ported one-for-one from screens-app.jsx's HATabBar.
// Outlined, hand-drawn feel, matching the rest of the HA identity.

import type { ColorValue } from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';

type IconProps = { color: ColorValue; size?: number };

export function IconHome({ color, size = 22 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 22 22" fill="none">
      <Path d="M3 10.5L11 3.5L19 10.5M5 9V18.5H17V9M9 18.5V13H13V18.5"
        stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"/>
    </Svg>
  );
}

export function IconImpact({ color, size = 22 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 22 22" fill="none">
      <Path d="M3 18L8 12L12 15L19 6" stroke={color} strokeWidth={1.8}
        strokeLinecap="round" strokeLinejoin="round" fill="none"/>
      <Circle cx={19} cy={6} r={1.5} fill={color}/>
    </Svg>
  );
}

export function IconCauses({ color, size = 22 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 22 22" fill="none">
      <Path d="M11 4L14 10L20 11L15.5 15.5L17 21L11 18L5 21L6.5 15.5L2 11L8 10L11 4Z"
        stroke={color} strokeWidth={1.6} strokeLinejoin="round" fill="none"/>
    </Svg>
  );
}

export function IconProfile({ color, size = 22 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 22 22" fill="none">
      <Circle cx={11} cy={8} r={3.5} stroke={color} strokeWidth={1.8}/>
      <Path d="M4 19C4 15 7 13 11 13C15 13 18 15 18 19"
        stroke={color} strokeWidth={1.8} strokeLinecap="round" fill="none"/>
    </Svg>
  );
}
