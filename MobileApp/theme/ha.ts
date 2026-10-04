// Human•App design tokens — palette, fonts, shadow recipes.
// Sourced from the design bundle (project/screens-shared.jsx).
// Imported by every screen + by the HA primitives in components/ha/.

import { Platform } from 'react-native';

export const HA = {
  sand:      '#F5ECD7',
  card:      '#FAF6EF',
  cream:     '#FFF8E8',
  terra:     '#C4622D',
  brown:     '#2C1A0E',
  brownSoft: '#5C3520',
  saffron:   '#E8A020',
  mu:        '#9A7458',
  skin:      '#C8865A',
  skinL:     '#DBA882',
  green:     '#5A9A68',
  greenBg:   '#EEF7EE',
  blue:      '#6B80D4',
  blueBg:    '#EEF2FF',
  red:       '#C45850',
  redBg:     '#FFF0EE',
  yellow:    '#F2B535',
  yellowBg:  '#FFF4E8',
  ink:       '#2C1A0E',
} as const;

// fontFamily strings used across the app. On web (Expo Web) the Google Fonts
// loaded in the HTML head resolve these; on native they fall back to system
// serif/sans — visual but acceptable until expo-font is wired.
export const haFonts = {
  body: Platform.select({
    web: "'DM Sans', system-ui, -apple-system, sans-serif",
    default: undefined,
  }),
  serif: Platform.select({
    web: "'Fraunces', Georgia, serif",
    default: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  }),
};

// Offset "hand-drawn" shadow recipe — emulates the CSS `3px 4px 0 color`
// drop shadow used everywhere on cards & buttons. RN doesn't support multi-axis
// offsets natively on Android shadow, so we apply elevation as a soft fallback.
export const haShadow = (color: string = HA.brown, dx: number = 3, dy: number = 4) => ({
  shadowColor: color,
  shadowOffset: { width: dx, height: dy },
  shadowOpacity: 1,
  shadowRadius: 0,
  elevation: 4,
});
