// Human•App design system primitives.
// Mirror of project/screens-shared.jsx in React Native form.
//
// Provides: HAShell, HALogo, HAButton, HACard, HAEyebrow, HATitle,
// StampIcon, ProgressDots, HAInput, HAPill — all sharing the warm
// sand/terra/saffron identity, brown 2px borders, offset shadows.

import { ReactNode } from 'react';
import {
  View, Text, TextInput, Pressable, ScrollView, StyleSheet,
  TextStyle, ViewStyle, KeyboardTypeOptions, TextInputProps,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HA, haFonts, haShadow } from '../../theme/ha';

// ── HAShell ────────────────────────────────────────────────────────────────
// Full-bleed page container with warm sand background. `pad` accepts a single
// number or a [v,h] / [t,h,b] tuple — mirrors the HTML `pad="56px 22px 28px"`.
type Pad = number | [number, number] | [number, number, number, number];

// Marges d'écran tenant compte de l'encoche et de la barre système (Android edge-to-edge,
// indicateur d'accueil iOS). Utilisé par tous les écrans.
export function useScreenPadding(): ViewStyle {
  const insets = useSafeAreaInsets();
  return {
    paddingTop: Math.max(insets.top + 16, 40),
    paddingHorizontal: 22,
    paddingBottom: insets.bottom + 28,
  };
}

function resolvePad(pad: Pad | undefined, screen: ViewStyle): ViewStyle {
  if (pad == null) return screen;
  if (typeof pad === 'number') return { padding: pad };
  if (pad.length === 2) return { paddingVertical: pad[0], paddingHorizontal: pad[1] };
  return {
    paddingTop: pad[0], paddingRight: pad[1],
    paddingBottom: pad[2], paddingLeft: pad[3],
  };
}

export function HAShell({
  children, bg = HA.sand, pad, scroll = false, contentStyle,
}: {
  children: ReactNode;
  bg?: string;
  pad?: Pad;
  scroll?: boolean;
  contentStyle?: ViewStyle;
}) {
  const padStyle = resolvePad(pad, useScreenPadding());
  const Content = scroll ? ScrollView : View;
  const inner = scroll
    ? { keyboardShouldPersistTaps: 'handled', contentContainerStyle: [{ flexGrow: 1 }, padStyle, contentStyle] }
    : { style: [{ flex: 1 }, padStyle, contentStyle] };
  return (
    <View style={[styles.shell, { backgroundColor: bg }]}>
      {/* @ts-ignore — inner spread differs by Scroll vs View */}
      <Content {...inner}>{children}</Content>
    </View>
  );
}

// ── HALogo ─────────────────────────────────────────────────────────────────
// Brand mark : "Human A(i)ds" — la lettre (i) entre parenthèses est en
// accent terra (ou la couleur passée en `dot`) pour reprendre la convention
// visuelle de l'identité (un caractère colorisé dans un mot serif italique).
// L'ancien nom "Human•App" est entièrement abandonné.
export function HALogo({
  size = 18, color = HA.brown, dot = HA.terra,
}: { size?: number; color?: string; dot?: string }) {
  return (
    <Text style={{
      fontFamily: haFonts.serif, fontStyle: 'italic',
      fontSize: size, color, lineHeight: size * 1.05,
      letterSpacing: -0.18, fontWeight: '300',
    }}>
      Human A<Text style={{ color: dot, fontStyle: 'normal', fontWeight: '500' }}>(i)</Text>ds
    </Text>
  );
}

// ── HAButton ───────────────────────────────────────────────────────────────
type Variant = 'primary' | 'ghost' | 'dark';
const VARIANTS: Record<Variant, { bg: string; fg: string; border: string; shadow: string }> = {
  primary: { bg: HA.terra,       fg: HA.cream, border: HA.terra, shadow: 'rgba(196,98,45,0.42)' },
  ghost:   { bg: 'transparent',  fg: HA.terra, border: HA.terra, shadow: 'transparent' },
  dark:    { bg: HA.brown,       fg: HA.cream, border: HA.brown, shadow: 'rgba(44,26,14,0.35)' },
};

export function HAButton({
  children, onPress, variant = 'primary', full = true, disabled = false,
  loading = false, style,
}: {
  children: ReactNode;
  onPress?: () => void;
  variant?: Variant;
  full?: boolean;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
}) {
  const v = VARIANTS[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      style={({ pressed }) => [
        styles.btn,
        {
          backgroundColor: v.bg,
          borderColor: v.border,
          width: full ? '100%' : undefined,
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
        },
        variant !== 'ghost' && haShadow(v.shadow),
        style,
      ]}
    >
      {loading
        ? <ActivityIndicator color={v.fg} />
        : typeof children === 'string'
          ? <Text style={[styles.btnLabel, { color: v.fg }]}>{children}</Text>
          : children}
    </Pressable>
  );
}

// ── HACard ─────────────────────────────────────────────────────────────────
export function HACard({
  children, selected = false, accent = HA.terra, style, onPress,
}: {
  children: ReactNode;
  selected?: boolean;
  accent?: string;
  style?: ViewStyle;
  onPress?: () => void;
}) {
  const borderColor = selected ? accent : HA.brown;
  const view = (
    <View style={[
      styles.card,
      {
        backgroundColor: selected ? HA.cream : HA.card,
        borderColor,
      },
      haShadow(borderColor),
      style,
    ]}>
      {children}
    </View>
  );
  return onPress
    ? <Pressable onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.92 : 1 })}>{view}</Pressable>
    : view;
}

// ── HAEyebrow ──────────────────────────────────────────────────────────────
export function HAEyebrow({
  children, color = HA.terra, style,
}: { children: ReactNode; color?: string; style?: TextStyle }) {
  return (
    <Text style={[{
      fontSize: 10, letterSpacing: 1.8, textTransform: 'uppercase',
      color, fontWeight: '600', fontFamily: haFonts.body,
    }, style]}>{children}</Text>
  );
}

// ── HATitle ────────────────────────────────────────────────────────────────
// Big serif title. Pass <Italic> inside to colorize a fragment in terra italic.
export function HATitle({
  children, size = 30, color = HA.brown, style,
}: { children: ReactNode; size?: number; color?: string; style?: TextStyle }) {
  return (
    <Text style={[{
      fontFamily: haFonts.serif, fontWeight: '300',
      fontSize: size, lineHeight: size * 1.1,
      color, letterSpacing: -size * 0.02,
    }, style]}>
      {children}
    </Text>
  );
}

// Inline italic accent — used inside <HATitle> for the terra emphasis word.
export function Italic({ children, color = HA.terra }: { children: ReactNode; color?: string }) {
  return (
    <Text style={{ color, fontStyle: 'italic', fontFamily: haFonts.serif }}>
      {children}
    </Text>
  );
}

// ── ProgressDots — 3-step onboarding progress bar ──────────────────────────
export function ProgressDots({ step = 1, total = 3 }: { step?: number; total?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 6, marginBottom: 18 }}>
      {Array.from({ length: total }).map((_, i) => (
        <View key={i} style={{
          height: 4, flex: 1, borderRadius: 2,
          backgroundColor: i < step ? HA.terra : 'rgba(44,26,14,0.12)',
        }}/>
      ))}
    </View>
  );
}

// ── StampIcon — tiny circular glyph used inside chips ──────────────────────
export function StampIcon({
  glyph, color = HA.terra, size = 26,
}: { glyph: string; color?: string; size?: number }) {
  return (
    <View style={[{
      width: size, height: size, borderRadius: size / 2,
      backgroundColor: HA.cream, borderWidth: 1.6, borderColor: HA.brown,
      alignItems: 'center', justifyContent: 'center',
    }, haShadow(HA.brown, 1.5, 2)]}>
      <Text style={{
        fontFamily: haFonts.serif, fontWeight: '700',
        fontSize: size * 0.55, color, lineHeight: size * 0.65,
      }}>{glyph}</Text>
    </View>
  );
}

// ── HAInput — labelled text input matching the design's offset-shadow style.
export function HAInput({
  label, value, onChangeText, secureTextEntry, keyboardType, placeholder,
  autoCapitalize = 'none', autoComplete,
}: {
  label: string;
  value: string;
  onChangeText: (s: string) => void;
  secureTextEntry?: boolean;
  keyboardType?: KeyboardTypeOptions;
  placeholder?: string;
  autoCapitalize?: TextInputProps['autoCapitalize'];
  autoComplete?: TextInputProps['autoComplete'];
}) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={{
        fontSize: 11, color: HA.mu, letterSpacing: 0.66,
        textTransform: 'uppercase', fontWeight: '600', fontFamily: haFonts.body,
      }}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        autoComplete={autoComplete}
        autoCorrect={false}
        accessibilityLabel={label}
        placeholder={placeholder}
        placeholderTextColor={HA.mu}
        style={[
          {
            backgroundColor: HA.card,
            borderWidth: 1.8, borderColor: HA.brown, borderRadius: 12,
            paddingVertical: 13, paddingHorizontal: 14,
            fontSize: 15, color: HA.brown, fontFamily: haFonts.body,
          },
          haShadow(HA.brown, 2, 3),
        ]}
      />
    </View>
  );
}

// ── HAPill — small status chip used in cards and headers ───────────────────
export function HAPill({
  children, color = HA.terra, bg = HA.sand,
}: { children: ReactNode; color?: string; bg?: string }) {
  return (
    <View style={{
      paddingHorizontal: 8, paddingVertical: 3, borderRadius: 100,
      backgroundColor: bg, borderWidth: 1, borderColor: 'rgba(196,98,45,0.3)',
      alignSelf: 'flex-start',
    }}>
      <Text style={{
        fontSize: 9.5, letterSpacing: 1, textTransform: 'uppercase',
        color, fontWeight: '600', fontFamily: haFonts.body,
      }}>{children}</Text>
    </View>
  );
}

// ── HAErrorBanner — small dashed banner reused everywhere errors surface ───
export function HAErrorBanner({ message }: { message: string }) {
  return (
    <View accessibilityRole="alert" style={{
      backgroundColor: HA.redBg,
      borderLeftWidth: 4, borderLeftColor: HA.red,
      paddingVertical: 10, paddingHorizontal: 12, borderRadius: 8,
    }}>
      <Text style={{ color: HA.red, fontSize: 14, fontWeight: '600', fontFamily: haFonts.body }}>
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1 },
  btn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 14, paddingHorizontal: 22,
    borderRadius: 100, borderWidth: 1.8,
  },
  btnLabel: {
    fontWeight: '600', fontSize: 15.5, fontFamily: haFonts.body,
  },
  card: {
    borderWidth: 2, borderRadius: 16, padding: 16,
  },
});
