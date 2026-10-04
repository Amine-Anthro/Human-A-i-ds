// ── Human•App — Onboarding screens ─────────────────────────────────────────
// 1. Splash    2. Welcome    3. ONG choice    4. Cause    5. Themes
// 6. Auth login    7. Auth register

// ──────────────────────────────────────────────────────────────────────────
// 1) SPLASH — first paint while we check the auth token
// ──────────────────────────────────────────────────────────────────────────
function ScreenSplash() {
  return (
    <HAShell pad="0">
      <div style={{
        flex: 1, display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', gap: 28,
      }}>
        {/* giant euro mark — same as the landing */}
        <div style={{
          fontFamily: haSerif, fontSize: 180, color: HA.saffron, lineHeight: 1,
          textShadow: `3px 4px 0 rgba(196,98,45,.18)`,
          filter: 'drop-shadow(0 0 40px rgba(232,160,32,.35))',
        }}>€</div>
        <HALogo size={26} />
        <div style={{ fontSize: 13, color: HA.mu, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
          Chaque clic change une vie
        </div>
        {/* loading dots */}
        <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
          {[0,1,2].map(i => (
            <div key={i} style={{
              width: 6, height: 6, borderRadius: '50%',
              background: i === 0 ? HA.terra : 'rgba(44,26,14,.2)',
            }}/>
          ))}
        </div>
      </div>
      <div style={{ textAlign: 'center', fontSize: 11, color: HA.mu, paddingBottom: 8 }}>
        v 1.0 · made with care
      </div>
    </HAShell>
  );
}

// ──────────────────────────────────────────────────────────────────────────
// 2) WELCOME — first onboarding step, before account creation
// ──────────────────────────────────────────────────────────────────────────
function ScreenWelcome() {
  return (
    <HAShell pad="56px 22px 28px">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <HALogo />
        <div style={{ fontSize: 12, color: HA.mu }}>FR</div>
      </div>

      {/* Hero illustration */}
      <div style={{
        margin: '28px -10px 14px', height: 240, position: 'relative',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        {/* glow */}
        <div style={{
          position: 'absolute', width: 220, height: 220, borderRadius: '50%',
          background: `radial-gradient(circle, rgba(232,160,32,.22) 0%, transparent 68%)`,
        }}/>
        {/* phone */}
        <div style={{
          width: 132, height: 240, background: HA.card,
          border: `2.4px solid ${HA.brown}`, borderRadius: 22,
          boxShadow: `3px 4px 0 ${HA.brown}`,
          padding: 10, display: 'flex', flexDirection: 'column', gap: 6,
          transform: 'rotate(-4deg)', position: 'relative',
        }}>
          <div style={{ height: 4, width: 36, background: HA.brown, borderRadius: 3, margin: '0 auto 4px' }}/>
          <div style={{ fontSize: 6, letterSpacing: '0.16em', color: HA.terra, fontWeight: 600 }}>QUIZ · GÉO</div>
          <div style={{ fontSize: 7, lineHeight: 1.5, color: HA.brown }}>Quelle org. aide à plus de 100M de pers. ?</div>
          <div style={{ background: HA.terra, color: '#fff', fontSize: 6.5, padding: '5px 6px', borderRadius: 5, fontWeight: 600 }}>A. PAM ✓</div>
          <div style={{ background: HA.greenBg, fontSize: 6.5, padding: '5px 6px', borderRadius: 5, border: `1px solid ${HA.green}` }}>B. MSF</div>
          <div style={{ background: HA.blueBg, fontSize: 6.5, padding: '5px 6px', borderRadius: 5, border: `1px solid ${HA.blue}` }}>C. UNICEF</div>
          <div style={{ flex: 1 }}/>
          <div style={{
            background: `linear-gradient(90deg, ${HA.saffron}, ${HA.yellow})`,
            color: HA.brown, fontWeight: 600, fontSize: 6, textAlign: 'center',
            padding: '4px 6px', borderRadius: 4,
          }}>✦ +0,003 € reversés</div>
        </div>
        {/* falling coin trail */}
        <svg style={{ position: 'absolute', top: -10, right: 40 }} width="80" height="200" viewBox="0 0 80 200" fill="none">
          {[{x:60,y:10,s:8},{x:40,y:60,s:6},{x:55,y:110,s:7},{x:35,y:160,s:5}].map((c, i) => (
            <g key={i} transform={`translate(${c.x} ${c.y})`}>
              <ellipse cx="0" cy="0" rx={c.s} ry={c.s*0.66} fill={HA.saffron} stroke="#8B5A0A" strokeWidth="0.8"/>
              <text x="0" y="2" textAnchor="middle" fontFamily="serif" fontWeight="700" fontSize={c.s*0.95} fill="#7A4A05">€</text>
            </g>
          ))}
        </svg>
      </div>

      <HAEyebrow>Bienvenue</HAEyebrow>
      <HATitle size={34} style={{ marginTop: 6 }}>
        Tes <i style={{ color: HA.terra, fontFamily: haSerif }}>5 minutes</i> quotidiennes en impact humanitaire.
      </HATitle>

      <div style={{
        marginTop: 14, padding: '14px 16px', background: HA.cream,
        border: `1.6px dashed ${HA.terra}`, borderRadius: 12,
        fontSize: 13.5, lineHeight: 1.55, color: HA.brownSoft,
      }}>
        Les revenus pub de tes quiz sont reversés à l'ONG de ton choix.
        <strong style={{ display: 'block', marginTop: 4, color: HA.terra }}>Tu joues. Elle agit.</strong>
      </div>

      <div style={{ flex: 1 }}/>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <HAButton>Commencer →</HAButton>
        <div style={{ textAlign: 'center', fontSize: 13, color: HA.terra, fontWeight: 600 }}>
          J'ai déjà un compte
        </div>
      </div>
    </HAShell>
  );
}

// ──────────────────────────────────────────────────────────────────────────
// 3) ONG CHOICE
// ──────────────────────────────────────────────────────────────────────────
const ONG_LIST = [
  { id: 1, short: 'PAM',    name: 'Programme Alimentaire Mondial', desc: 'Lutte contre la faim dans le monde.', meta: 'Rations',     icon: MetaRice,    color: HA.saffron, selected: true },
  { id: 2, short: 'UNICEF', name: 'Fonds des Nations Unies pour l\'enfance', desc: 'Eau, vaccins, éducation pour les enfants.', meta: 'Litres d\'eau', icon: MetaWater,  color: '#4A9EB5' },
  { id: 3, short: 'MSF',    name: 'Médecins Sans Frontières', desc: 'Soins médicaux d\'urgence sur le terrain.', meta: 'Consultations', icon: MetaPill,    color: HA.red },
  { id: 4, short: 'CICR',   name: 'Croix-Rouge internationale', desc: 'Protection des civils en zone de conflit.', meta: 'Messages', icon: MetaLetters, color: '#D45050' },
  { id: 5, short: 'HCR',    name: 'Haut Commissariat aux Réfugiés', desc: 'Abri et protection pour les déplacés.', meta: 'Abris', icon: MetaShelter, color: HA.terra },
];

function ScreenOngChoice() {
  return (
    <HAShell pad="56px 22px 24px">
      <ProgressDots step={1} total={3} />
      <HAEyebrow>Étape 1 / 3</HAEyebrow>
      <HATitle size={30} style={{ marginTop: 4 }}>
        Choisis ton <i style={{ color: HA.terra, fontFamily: haSerif }}>ONG</i>.
      </HATitle>
      <div style={{ fontSize: 13.5, color: HA.mu, marginTop: 6, lineHeight: 1.5 }}>
        Tes revenus pub seront reversés à elle, chaque jour.
      </div>

      <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 12, overflow: 'auto', flex: 1 }}>
        {ONG_LIST.map(o => {
          const Icon = o.icon;
          return (
            <div key={o.id} style={{
              background: o.selected ? HA.cream : HA.card,
              border: `2px solid ${o.selected ? HA.terra : HA.brown}`,
              borderRadius: 14,
              boxShadow: `3px 4px 0 ${o.selected ? HA.terra : HA.brown}`,
              padding: '12px 14px',
              display: 'flex', gap: 12, alignItems: 'center',
            }}>
              <div style={{
                width: 52, height: 52, flexShrink: 0,
                background: HA.sand, borderRadius: 10,
                border: `1.5px solid ${HA.brown}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}><Icon size={40}/></div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                  <div style={{ fontFamily: haSerif, fontWeight: 700, fontSize: 17, color: HA.brown, letterSpacing: '-0.01em' }}>{o.short}</div>
                  {o.selected && <div style={{ fontSize: 10, color: HA.terra, fontWeight: 600, letterSpacing: '0.1em' }}>● CHOISIE</div>}
                </div>
                <div style={{ fontSize: 11.5, color: HA.mu, marginTop: 1 }}>{o.name}</div>
                <div style={{ fontSize: 11, color: o.color, marginTop: 4, fontWeight: 600 }}>{o.meta}</div>
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ marginTop: 14 }}><HAButton>Suivant →</HAButton></div>
    </HAShell>
  );
}

// ──────────────────────────────────────────────────────────────────────────
// 4) CAUSE CHOICE
// ──────────────────────────────────────────────────────────────────────────
const CAUSES = [
  { id: 1, name: 'Corne de l\'Afrique',  desc: 'Sécheresse et insécurité alimentaire aiguë.', tag: 'Urgence', sel: true },
  { id: 2, name: 'Yémen',                desc: '17 M de personnes en insécurité alimentaire.', tag: 'Crise prolongée' },
  { id: 3, name: 'Ukraine',              desc: 'Aide alimentaire d\'urgence aux civils.', tag: 'Conflit' },
  { id: 4, name: 'Sahel',                desc: 'Malnutrition infantile dans 6 pays.', tag: 'Long terme' },
  { id: 5, name: 'Madagascar',           desc: 'Programme nutrition mère-enfant.', tag: 'Développement' },
];
function ScreenCauseChoice() {
  return (
    <HAShell pad="56px 22px 24px">
      <ProgressDots step={2} total={3} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{ fontSize: 13, color: HA.terra, fontWeight: 600 }}>← PAM</span>
      </div>
      <HAEyebrow>Étape 2 / 3</HAEyebrow>
      <HATitle size={28} style={{ marginTop: 4 }}>
        Quelle <i style={{ color: HA.terra, fontFamily: haSerif }}>crise</i> veux-tu soutenir&nbsp;?
      </HATitle>
      <div style={{ fontSize: 13.5, color: HA.mu, marginTop: 6, lineHeight: 1.5 }}>
        Au sein du PAM. Tu pourras changer à tout moment.
      </div>

      <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 10, overflow: 'auto', flex: 1 }}>
        {CAUSES.map(c => (
          <div key={c.id} style={{
            background: c.sel ? HA.cream : HA.card,
            border: `2px solid ${c.sel ? HA.terra : HA.brown}`,
            borderRadius: 14,
            boxShadow: `3px 4px 0 ${c.sel ? HA.terra : HA.brown}`,
            padding: '12px 14px',
            position: 'relative',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
              <div style={{ fontFamily: haSerif, fontWeight: 700, fontSize: 16, color: HA.brown }}>{c.name}</div>
              <div style={{
                fontSize: 9.5, letterSpacing: '0.1em', textTransform: 'uppercase',
                color: HA.terra, fontWeight: 600, background: HA.sand,
                padding: '3px 8px', borderRadius: 100, border: `1px solid rgba(196,98,45,.3)`,
                flexShrink: 0,
              }}>{c.tag}</div>
            </div>
            <div style={{ fontSize: 12.5, color: HA.mu, marginTop: 4, lineHeight: 1.5 }}>{c.desc}</div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 14, display: 'flex', gap: 10 }}>
        <HAButton variant="ghost" full={false} style={{ flex: 1 }}>Retour</HAButton>
        <HAButton style={{ flex: 1.4 }}>Suivant →</HAButton>
      </div>
    </HAShell>
  );
}

// ──────────────────────────────────────────────────────────────────────────
// 5) THEMES — chips
// ──────────────────────────────────────────────────────────────────────────
const THEMES = [
  { id: 1, name: 'Géographie',    glyph: 'G', sel: true  },
  { id: 2, name: 'Histoire',      glyph: 'H', sel: true  },
  { id: 3, name: 'Sciences',      glyph: 'S' },
  { id: 4, name: 'Climat',        glyph: 'C', sel: true  },
  { id: 5, name: 'Santé',         glyph: '+' },
  { id: 6, name: 'Sport',         glyph: '⚐' },
  { id: 7, name: 'Cinéma',        glyph: '▷' },
  { id: 8, name: 'Musique',       glyph: '♪' },
  { id: 9, name: 'Littérature',   glyph: 'L' },
  { id: 10, name: 'Cuisine',      glyph: '∂' },
  { id: 11, name: 'Économie',     glyph: '€' },
  { id: 12, name: 'Tech',         glyph: '⌘' },
];
function ScreenThemes() {
  return (
    <HAShell pad="56px 22px 24px">
      <ProgressDots step={3} total={3} />
      <HAEyebrow>Étape 3 / 3</HAEyebrow>
      <HATitle size={30} style={{ marginTop: 4 }}>
        Tes <i style={{ color: HA.terra, fontFamily: haSerif }}>thèmes</i> préférés&nbsp;?
      </HATitle>
      <div style={{ fontSize: 13.5, color: HA.mu, marginTop: 6, lineHeight: 1.5 }}>
        On te proposera des quiz sur ces sujets. Choisis-en plusieurs.
      </div>

      <div style={{
        marginTop: 18, display: 'flex', flexWrap: 'wrap', gap: 8, overflow: 'auto', flex: 1, alignContent: 'flex-start',
      }}>
        {THEMES.map(t => (
          <div key={t.id} style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            padding: '9px 14px 9px 9px', borderRadius: 100,
            background: t.sel ? HA.terra : HA.card,
            color: t.sel ? HA.cream : HA.brown,
            border: `1.6px solid ${t.sel ? HA.terra : HA.brown}`,
            boxShadow: t.sel ? `2px 3px 0 rgba(196,98,45,.4)` : `2px 3px 0 ${HA.brown}`,
            fontSize: 13.5, fontWeight: 500,
          }}>
            <span style={{
              width: 22, height: 22, borderRadius: '50%',
              background: t.sel ? HA.cream : HA.sand,
              color: t.sel ? HA.terra : HA.brown,
              fontFamily: haSerif, fontWeight: 700, fontSize: 12,
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              border: `1.2px solid ${t.sel ? HA.cream : HA.brown}`,
            }}>{t.glyph}</span>
            {t.name}
          </div>
        ))}
      </div>

      <div style={{ fontSize: 12.5, color: HA.mu, textAlign: 'center', marginTop: 10 }}>
        3 thèmes choisis
      </div>
      <div style={{ marginTop: 8 }}><HAButton>Terminer →</HAButton></div>
    </HAShell>
  );
}

// ──────────────────────────────────────────────────────────────────────────
// 6) AUTH — login
// ──────────────────────────────────────────────────────────────────────────
function HAInput({ label, value, type = 'text' }) {
  return (
    <div>
      <div style={{ fontSize: 11, color: HA.mu, letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 6, fontWeight: 600 }}>{label}</div>
      <div style={{
        background: HA.card, border: `1.8px solid ${HA.brown}`,
        borderRadius: 12, padding: '13px 14px', fontSize: 15, color: HA.brown,
        boxShadow: `2px 3px 0 ${HA.brown}`,
      }}>{type === 'password' ? '••••••••••' : value}</div>
    </div>
  );
}

function ScreenAuth({ mode = 'login' }) {
  const isReg = mode === 'register';
  return (
    <HAShell pad="56px 22px 28px">
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ fontSize: 18, color: HA.brown }}>←</div>
        <HALogo size={16} />
      </div>

      <div style={{ marginTop: 32 }}>
        <HAEyebrow>{isReg ? 'Créer un compte' : 'Bon retour'}</HAEyebrow>
        <HATitle size={32} style={{ marginTop: 6 }}>
          {isReg
            ? <>Rejoins la <i style={{ color: HA.terra, fontFamily: haSerif }}>communauté</i>.</>
            : <>Se <i style={{ color: HA.terra, fontFamily: haSerif }}>reconnecter</i>.</>}
        </HATitle>
      </div>

      <div style={{ marginTop: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
        {isReg && <HAInput label="Nom d'utilisateur" value="celestine_84" />}
        <HAInput label="Email" value="celestine@studio.fr" />
        <HAInput label="Mot de passe" value="" type="password" />
        {!isReg && (
          <div style={{ textAlign: 'right', fontSize: 12.5, color: HA.terra, fontWeight: 600 }}>
            Mot de passe oublié ?
          </div>
        )}
      </div>

      <div style={{ flex: 1 }}/>

      <HAButton>{isReg ? 'Créer mon compte' : 'Se connecter'}</HAButton>

      <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '16px 0 12px' }}>
        <div style={{ flex: 1, height: 1, background: 'rgba(44,26,14,.15)' }}/>
        <div style={{ fontSize: 12, color: HA.mu }}>ou</div>
        <div style={{ flex: 1, height: 1, background: 'rgba(44,26,14,.15)' }}/>
      </div>

      <HAButton variant="ghost">Continuer sans compte</HAButton>

      <div style={{ textAlign: 'center', fontSize: 12.5, color: HA.mu, marginTop: 14, lineHeight: 1.5 }}>
        {isReg ? 'Déjà un compte ? ' : 'Pas encore de compte ? '}
        <span style={{ color: HA.terra, fontWeight: 600 }}>{isReg ? 'Se connecter' : 'S\'inscrire'}</span>
      </div>
    </HAShell>
  );
}

// ── shared : progress dots used in onboarding ─────────────────────────────
function ProgressDots({ step = 1, total = 3 }) {
  return (
    <div style={{ display: 'flex', gap: 6, marginBottom: 18 }}>
      {Array.from({ length: total }).map((_, i) => (
        <div key={i} style={{
          height: 4, flex: 1, borderRadius: 2,
          background: i < step ? HA.terra : 'rgba(44,26,14,.12)',
        }}/>
      ))}
    </div>
  );
}

Object.assign(window, {
  ScreenSplash, ScreenWelcome, ScreenOngChoice, ScreenCauseChoice,
  ScreenThemes, ScreenAuth, ONG_LIST, THEMES,
});
