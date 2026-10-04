// ── Human•App — Shared design system ────────────────────────────────────────
// Palette, typo, primitives & illustrations reused across every screen.

const HA = {
  sand:   '#F5ECD7',
  card:   '#FAF6EF',
  cream:  '#FFF8E8',
  terra:  '#C4622D',
  brown:  '#2C1A0E',
  brownSoft: '#5C3520',
  saffron:'#E8A020',
  mu:     '#9A7458',
  skin:   '#C8865A',
  skinL:  '#DBA882',
  green:  '#5A9A68',
  greenBg:'#EEF7EE',
  blue:   '#6B80D4',
  blueBg: '#EEF2FF',
  red:    '#C45850',
  redBg:  '#FFF0EE',
  yellow: '#F2B535',
  yellowBg:'#FFF4E8',
  ink:    '#2C1A0E',
};

const haFont = `'DM Sans', system-ui, -apple-system, sans-serif`;
const haSerif = `'Fraunces', Georgia, serif`;

// Soft paper-noise overlay used inside the iPhone viewport for warmth.
const NOISE_URL = `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;

// ── Layout shell — sits inside the iOS device viewport ──────────────────────
function HAShell({ children, bg = HA.sand, pad = '64px 22px 28px', noNoise = false }) {
  return (
    <div style={{
      position: 'absolute', inset: 0, background: bg,
      fontFamily: haFont, color: HA.brown,
      display: 'flex', flexDirection: 'column',
      overflow: 'hidden',
    }}>
      {!noNoise && (
        <div style={{
          position: 'absolute', inset: 0, pointerEvents: 'none',
          opacity: 0.045, backgroundImage: NOISE_URL, zIndex: 0,
        }}/>
      )}
      <div style={{ position: 'relative', zIndex: 1, padding: pad, flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        {children}
      </div>
    </div>
  );
}

// ── Brand mark ──────────────────────────────────────────────────────────────
function HALogo({ size = 18, color = HA.brown, dot = HA.terra }) {
  return (
    <div style={{ fontFamily: haSerif, fontStyle: 'italic', fontSize: size, color, lineHeight: 1, letterSpacing: '-0.01em' }}>
      Human<span style={{ color: dot, fontStyle: 'normal', margin: '0 1px' }}>•</span>App
    </div>
  );
}

// ── Primary pill button (hand-drawn offset shadow) ──────────────────────────
function HAButton({ children, onPress, variant = 'primary', full = true, style = {} }) {
  const base = {
    primary: { bg: HA.terra, fg: HA.cream, shadow: 'rgba(196,98,45,.42)', border: HA.terra },
    ghost:   { bg: 'transparent', fg: HA.terra, shadow: 'transparent', border: HA.terra },
    dark:    { bg: HA.brown, fg: HA.cream, shadow: 'rgba(44,26,14,.35)', border: HA.brown },
  }[variant];
  return (
    <div style={{
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8,
      padding: '14px 22px', borderRadius: 100, fontWeight: 600, fontSize: 15.5,
      background: base.bg, color: base.fg, border: `1.8px solid ${base.border}`,
      boxShadow: variant === 'ghost' ? 'none' : `3px 4px 0 ${base.shadow}`,
      width: full ? '100%' : 'auto', boxSizing: 'border-box', cursor: 'pointer',
      ...style,
    }}>
      {children}
    </div>
  );
}

// ── Card with brown border + offset shadow ──────────────────────────────────
function HACard({ children, selected = false, style = {}, accent = HA.terra }) {
  return (
    <div style={{
      background: selected ? HA.cream : HA.card,
      border: `2px solid ${selected ? accent : HA.brown}`,
      borderRadius: 16,
      boxShadow: `3px 4px 0 ${selected ? accent : HA.brown}`,
      padding: 16, position: 'relative',
      ...style,
    }}>
      {children}
    </div>
  );
}

// ── Section eyebrow ────────────────────────────────────────────────────────
function HAEyebrow({ children, color = HA.terra }) {
  return (
    <div style={{
      fontSize: 10, letterSpacing: '0.18em', textTransform: 'uppercase',
      color, fontWeight: 600,
    }}>{children}</div>
  );
}

// ── Big serif title with italic accent (Fraunces) ──────────────────────────
function HATitle({ children, size = 30, color = HA.brown, style = {} }) {
  return (
    <h1 style={{
      fontFamily: haSerif, fontWeight: 300, fontSize: size, lineHeight: 1.08,
      color, letterSpacing: '-0.02em', margin: 0, textWrap: 'balance', ...style,
    }}>{children}</h1>
  );
}

// ── Hand-drawn metaphor illustrations (matches landing) ────────────────────
function MetaWater({ size = 48 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" fill="none">
      <path d="M28 4Q46 26 46 40A18 18 0 0 1 10 40Q10 26 28 4Z" fill="#4A9EB5" opacity=".24" stroke={HA.brownSoft} strokeWidth="2"/>
      <path d="M22 36Q22 42 28 42" stroke={HA.brownSoft} strokeWidth="1.6" fill="none" strokeLinecap="round" opacity=".6"/>
    </svg>
  );
}
function MetaRice({ size = 48 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" fill="none">
      <path d="M6 36Q6 48 28 50Q50 48 50 36L47 22Q44 14 28 14Q12 14 9 22Z" fill={HA.saffron} opacity=".24" stroke={HA.brownSoft} strokeWidth="2"/>
      <ellipse cx="28" cy="22" rx="19" ry="8" fill={HA.card} stroke={HA.brownSoft} strokeWidth="1.8"/>
      <circle cx="22" cy="34" r="2" fill={HA.skin} opacity=".75"/>
      <circle cx="28" cy="30" r="2" fill={HA.skin} opacity=".75"/>
      <circle cx="34" cy="36" r="2" fill={HA.skin} opacity=".75"/>
    </svg>
  );
}
function MetaPill({ size = 48 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" fill="none">
      <ellipse cx="28" cy="32" rx="20" ry="11" fill={HA.saffron} opacity=".3" stroke={HA.brownSoft} strokeWidth="2" transform="rotate(-30 28 32)"/>
      <line x1="12" y1="20" x2="44" y2="44" stroke={HA.brownSoft} strokeWidth="1.6"/>
    </svg>
  );
}
function MetaLetters({ size = 48 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" fill="none">
      <rect x="6" y="14" width="44" height="30" rx="3" fill="#D45050" opacity=".22" stroke={HA.brownSoft} strokeWidth="2"/>
      <path d="M6 14L28 32L50 14" stroke={HA.brownSoft} strokeWidth="1.8" fill="none"/>
    </svg>
  );
}
function MetaShelter({ size = 48 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" fill="none">
      <path d="M8 46L28 10L48 46Z" fill={HA.terra} opacity=".22" stroke={HA.brownSoft} strokeWidth="2"/>
      <line x1="8" y1="46" x2="48" y2="46" stroke={HA.brownSoft} strokeWidth="2"/>
      <rect x="24" y="32" width="8" height="14" rx="2" fill={HA.brownSoft} opacity=".35"/>
    </svg>
  );
}

// ── Tiny stamp-style icon for chip/category ────────────────────────────────
function StampIcon({ glyph, color = HA.terra, size = 26 }) {
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%',
      background: HA.cream, border: `1.6px solid ${HA.brown}`,
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: haSerif, fontWeight: 700, fontSize: size * 0.55, color,
      boxShadow: `1.5px 2px 0 ${HA.brown}`, flexShrink: 0,
    }}>{glyph}</div>
  );
}

Object.assign(window, {
  HA, haFont, haSerif, NOISE_URL,
  HAShell, HALogo, HAButton, HACard, HAEyebrow, HATitle, StampIcon,
  MetaWater, MetaRice, MetaPill, MetaLetters, MetaShelter,
});
