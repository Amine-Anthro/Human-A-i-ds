// Hand-drawn metaphor illustrations — ported from project/screens-shared.jsx.
// Each ONG has its own visceral "concrete" impact metaphor:
//   PAM   → rice bowl (grains)        UNICEF → water drop (litres)
//   MSF   → pill (consultations)      CICR   → letter (messages)
//   HCR   → tent / shelter (m² roof)
//
// MetaphorIcon picks the right one from the backend's `metaphorType` string,
// matching the values seeded in seed_dev.sql.

import Svg, { Path, Ellipse, Circle, Line, Rect, Defs, LinearGradient, Stop } from 'react-native-svg';
import { HA } from '../../theme/ha';

type IconProps = { size?: number };

export function MetaWater({ size = 48 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 56 56" fill="none">
      <Path d="M28 4Q46 26 46 40A18 18 0 0 1 10 40Q10 26 28 4Z"
        fill="#4A9EB5" fillOpacity={0.24} stroke={HA.brownSoft} strokeWidth={2}/>
      <Path d="M22 36Q22 42 28 42" stroke={HA.brownSoft} strokeWidth={1.6}
        fill="none" strokeLinecap="round" opacity={0.6}/>
    </Svg>
  );
}

export function MetaRice({ size = 48 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 56 56" fill="none">
      <Path d="M6 36Q6 48 28 50Q50 48 50 36L47 22Q44 14 28 14Q12 14 9 22Z"
        fill={HA.saffron} fillOpacity={0.24} stroke={HA.brownSoft} strokeWidth={2}/>
      <Ellipse cx={28} cy={22} rx={19} ry={8} fill={HA.card} stroke={HA.brownSoft} strokeWidth={1.8}/>
      <Circle cx={22} cy={34} r={2} fill={HA.skin} opacity={0.75}/>
      <Circle cx={28} cy={30} r={2} fill={HA.skin} opacity={0.75}/>
      <Circle cx={34} cy={36} r={2} fill={HA.skin} opacity={0.75}/>
    </Svg>
  );
}

export function MetaPill({ size = 48 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 56 56" fill="none">
      <Ellipse cx={28} cy={32} rx={20} ry={11} fill={HA.saffron} fillOpacity={0.3}
        stroke={HA.brownSoft} strokeWidth={2} transform="rotate(-30 28 32)"/>
      <Line x1={12} y1={20} x2={44} y2={44} stroke={HA.brownSoft} strokeWidth={1.6}/>
    </Svg>
  );
}

export function MetaLetters({ size = 48 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 56 56" fill="none">
      <Rect x={6} y={14} width={44} height={30} rx={3} fill="#D45050" fillOpacity={0.22}
        stroke={HA.brownSoft} strokeWidth={2}/>
      <Path d="M6 14L28 32L50 14" stroke={HA.brownSoft} strokeWidth={1.8} fill="none"/>
    </Svg>
  );
}

export function MetaShelter({ size = 48 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 56 56" fill="none">
      <Path d="M8 46L28 10L48 46Z" fill={HA.terra} fillOpacity={0.22}
        stroke={HA.brownSoft} strokeWidth={2}/>
      <Line x1={8} y1={46} x2={48} y2={46} stroke={HA.brownSoft} strokeWidth={2}/>
      <Rect x={24} y={32} width={8} height={14} rx={2} fill={HA.brownSoft} opacity={0.35}/>
    </Svg>
  );
}

// ── Big smile face used on the result screen — pulled from screens-app.jsx.
export function SmileFace({ size = 120 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 108 108">
      <Path d="M13 50Q15 17 54 9Q93 17 95 50" fill={HA.brownSoft}/>
      <Circle cx={54} cy={62} r={43} fill={HA.skinL} stroke={HA.brownSoft} strokeWidth={2.5}/>
      <Ellipse cx={10} cy={64} rx={7} ry={9} fill={HA.skin} stroke={HA.brownSoft} strokeWidth={2}/>
      <Ellipse cx={98} cy={64} rx={7} ry={9} fill={HA.skin} stroke={HA.brownSoft} strokeWidth={2}/>
      <Path d="M37 55Q42 50 47 55" stroke={HA.brownSoft} strokeWidth={2.4} fill="none" strokeLinecap="round"/>
      <Path d="M61 55Q66 50 71 55" stroke={HA.brownSoft} strokeWidth={2.4} fill="none" strokeLinecap="round"/>
      <Ellipse cx={33} cy={70} rx={8} ry={5} fill="#E88060" opacity={0.35}/>
      <Ellipse cx={75} cy={70} rx={8} ry={5} fill="#E88060" opacity={0.35}/>
      <Path d="M33 78Q54 97 75 78" stroke={HA.brownSoft} strokeWidth={3} fill="none" strokeLinecap="round"/>
    </Svg>
  );
}

// ── Sparkline used on the ONG-detail community impact card ───────────────
// Draws the real monthly totals (oldest first). Needs at least two points.
export function ImpactSparkline({ values, height = 60 }: { values: number[]; height?: number }) {
  const max = Math.max(...values, Number.EPSILON);
  const line = values
    .map((v, i) => `${i === 0 ? 'M' : 'L'}${(i / (values.length - 1)) * 280} ${56 - (v / max) * 52}`)
    .join(' ');
  return (
    <Svg viewBox="0 0 280 60" width="100%" height={height}>
      <Defs>
        <LinearGradient id="hagrad" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor={HA.saffron}/>
          <Stop offset="100%" stopColor={HA.saffron} stopOpacity={0}/>
        </LinearGradient>
      </Defs>
      <Path
        d={`${line} L280 60 L0 60 Z`}
        fill="url(#hagrad)" opacity={0.25}
      />
      <Path
        d={line}
        stroke={HA.terra} strokeWidth={2.2} fill="none" strokeLinecap="round"
      />
    </Svg>
  );
}

// Resolves the backend's metaphorType string into the matching illustration.
// Falls back to MetaRice if the type is unknown (defensive against new ONGs).
const ICONS: Record<string, (p: IconProps) => any> = {
  water:    MetaWater,
  rice:     MetaRice,
  pills:    MetaPill,
  letters:  MetaLetters,
  shelter:  MetaShelter,
};

export function MetaphorIcon({
  type, size = 48,
}: { type: string | null | undefined; size?: number }) {
  const Cmp = (type && ICONS[type]) || MetaRice;
  return <Cmp size={size}/>;
}
