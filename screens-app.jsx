// ── Human•App — In-app screens ────────────────────────────────────────────
// 8. Home (tabs)   9. Quiz   10. Result/Impact   11. Profile   12. ONG detail

// ── Bottom tab bar (shared) ───────────────────────────────────────────────
function HATabBar({ active = 'home' }) {
  const items = [
    { id: 'home',    label: 'Quiz',   glyph: <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><circle cx="11" cy="11" r="8.5" stroke="currentColor" strokeWidth="1.8"/><path d="M8 9.5C8 7.5 9.5 6.5 11 6.5C12.5 6.5 14 7.5 14 9.5C14 11 11 11 11 13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" fill="none"/><circle cx="11" cy="16" r="1" fill="currentColor"/></svg> },
    { id: 'impact',  label: 'Impact', glyph: <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><path d="M3 18L8 12L12 15L19 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none"/><circle cx="19" cy="6" r="1.5" fill="currentColor"/></svg> },
    { id: 'causes',  label: 'Causes', glyph: <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><path d="M11 4L14 10L20 11L15.5 15.5L17 21L11 18L5 21L6.5 15.5L2 11L8 10L11 4Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" fill="none"/></svg> },
    { id: 'me',      label: 'Profil', glyph: <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><circle cx="11" cy="8" r="3.5" stroke="currentColor" strokeWidth="1.8"/><path d="M4 19C4 15 7 13 11 13C15 13 18 15 18 19" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" fill="none"/></svg> },
  ];
  return (
    <div style={{
      background: HA.card, borderTop: `1.5px solid ${HA.brown}`,
      padding: '10px 8px 14px', display: 'flex', justifyContent: 'space-around',
      position: 'relative', zIndex: 2,
    }}>
      {items.map(it => {
        const on = it.id === active;
        return (
          <div key={it.id} style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3,
            color: on ? HA.terra : HA.mu, flex: 1, padding: '4px 0',
            position: 'relative',
          }}>
            {on && <div style={{
              position: 'absolute', top: -12, width: 30, height: 3, borderRadius: 2,
              background: HA.terra,
            }}/>}
            {it.glyph}
            <div style={{ fontSize: 10.5, fontWeight: on ? 600 : 500, letterSpacing: '0.02em' }}>{it.label}</div>
          </div>
        );
      })}
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────
// 8) HOME — daily quiz hub
// ──────────────────────────────────────────────────────────────────────────
function ScreenHome() {
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', background: HA.sand, fontFamily: haFont, color: HA.brown }}>
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: 0.045, backgroundImage: NOISE_URL }}/>
      <div style={{ flex: 1, overflow: 'auto', position: 'relative', zIndex: 1, padding: '56px 22px 18px' }}>

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 13, color: HA.mu }}>Bonjour Célestine,</div>
            <HALogo size={20} />
          </div>
          <div style={{
            background: HA.cream, border: `1.6px solid ${HA.brown}`, borderRadius: 100,
            padding: '6px 11px', display: 'flex', alignItems: 'center', gap: 6,
            boxShadow: `2px 3px 0 ${HA.brown}`,
          }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: HA.saffron }}/>
            <div style={{ fontSize: 12, fontWeight: 600 }}>🔥 7 jours</div>
          </div>
        </div>

        {/* Today impact */}
        <div style={{ marginTop: 20, position: 'relative' }}>
          <HAEyebrow>Aujourd'hui · communauté</HAEyebrow>
          <div style={{
            fontFamily: haSerif, fontSize: 46, color: HA.saffron, lineHeight: 1,
            marginTop: 6, letterSpacing: '-0.02em', textShadow: `2px 3px 0 rgba(196,98,45,.12)`,
          }}>2 847 321 €</div>
          <div style={{ fontSize: 12, color: HA.mu, marginTop: 4 }}>générés en temps réel · +12 € depuis ton dernier passage</div>
        </div>

        {/* Daily quiz card */}
        <div style={{
          marginTop: 22, background: HA.cream, border: `2.4px solid ${HA.brown}`,
          borderRadius: 18, boxShadow: `4px 5px 0 ${HA.brown}`,
          padding: 18, position: 'relative', overflow: 'hidden',
        }}>
          <div style={{
            position: 'absolute', top: -40, right: -40, width: 140, height: 140,
            borderRadius: '50%', background: `radial-gradient(circle, rgba(232,160,32,.28) 0%, transparent 70%)`,
          }}/>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <HAEyebrow color={HA.terra}>Quiz du jour · Géographie</HAEyebrow>
            <div style={{ fontSize: 11, color: HA.mu }}>Question 1 / 5</div>
          </div>
          <div style={{ fontFamily: haSerif, fontSize: 24, lineHeight: 1.15, color: HA.brown, marginTop: 10, letterSpacing: '-0.01em', position: 'relative' }}>
            Quelle org. fournit l'aide alimentaire à plus de <i style={{ color: HA.terra }}>100 millions</i> de personnes&nbsp;?
          </div>
          <div style={{ marginTop: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontSize: 12, color: HA.brownSoft }}>≈ 3 min · 5 questions</div>
            <div style={{
              background: HA.terra, color: HA.cream, padding: '8px 14px', borderRadius: 100,
              fontSize: 13, fontWeight: 600, boxShadow: `2px 3px 0 rgba(196,98,45,.4)`,
            }}>Jouer →</div>
          </div>
        </div>

        {/* My ONG progress */}
        <div style={{ marginTop: 22 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <HAEyebrow>Mon ONG</HAEyebrow>
            <div style={{ fontSize: 12, color: HA.terra, fontWeight: 600 }}>Changer</div>
          </div>
          <div style={{
            marginTop: 8, background: HA.card, border: `2px solid ${HA.brown}`,
            borderRadius: 14, boxShadow: `3px 4px 0 ${HA.brown}`, padding: 14,
            display: 'flex', gap: 12, alignItems: 'center',
          }}>
            <div style={{
              width: 50, height: 50, flexShrink: 0, background: HA.sand,
              borderRadius: 10, border: `1.5px solid ${HA.brown}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}><MetaRice size={40}/></div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <div style={{ fontFamily: haSerif, fontWeight: 700, fontSize: 16 }}>PAM</div>
                <div style={{ fontSize: 12, color: HA.saffron, fontWeight: 600 }}>1 240 g de riz</div>
              </div>
              <div style={{ fontSize: 11, color: HA.mu, marginTop: 1 }}>Corne de l'Afrique · ton impact</div>
              {/* progress */}
              <div style={{ marginTop: 8, height: 6, background: HA.sand, borderRadius: 3, border: `1px solid rgba(44,26,14,.15)`, overflow: 'hidden' }}>
                <div style={{ width: '64%', height: '100%', background: HA.saffron, borderRadius: 3 }}/>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: HA.mu, marginTop: 4 }}>
                <span>1 240 / 2 000 g</span>
                <span>Prochain palier : 1 ration complète</span>
              </div>
            </div>
          </div>
        </div>

        {/* Themes shortcuts */}
        <div style={{ marginTop: 22 }}>
          <HAEyebrow>Tes thèmes</HAEyebrow>
          <div style={{ marginTop: 8, display: 'flex', gap: 8, overflow: 'auto', paddingBottom: 4 }}>
            {[
              { g: 'G', label: 'Géo',     c: HA.terra },
              { g: 'H', label: 'Histoire',c: HA.brown },
              { g: 'C', label: 'Climat',  c: HA.green },
              { g: '+', label: 'Autres',  c: HA.mu },
            ].map(t => (
              <div key={t.label} style={{
                display: 'flex', alignItems: 'center', gap: 7, flexShrink: 0,
                background: HA.card, border: `1.6px solid ${HA.brown}`,
                borderRadius: 100, padding: '7px 12px 7px 6px',
                boxShadow: `2px 3px 0 ${HA.brown}`, fontSize: 13, fontWeight: 500,
              }}>
                <StampIcon glyph={t.g} color={t.c} size={22}/>
                {t.label}
              </div>
            ))}
          </div>
        </div>

        <div style={{ height: 8 }}/>
      </div>
      <HATabBar active="home"/>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────
// 9) QUIZ — playing a question (matches the landing's phone mock-up at scale)
// ──────────────────────────────────────────────────────────────────────────
function ScreenQuiz() {
  return (
    <HAShell pad="56px 22px 24px">
      {/* top: close + progress + timer */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{
          width: 34, height: 34, borderRadius: 100, background: HA.card,
          border: `1.6px solid ${HA.brown}`, boxShadow: `2px 3px 0 ${HA.brown}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 16, color: HA.brown,
        }}>×</div>
        <div style={{ flex: 1, height: 6, background: HA.card, border: `1.4px solid ${HA.brown}`, borderRadius: 4, overflow: 'hidden' }}>
          <div style={{ width: '40%', height: '100%', background: HA.terra }}/>
        </div>
        <div style={{
          fontFamily: haSerif, fontSize: 18, color: HA.brown,
          background: HA.cream, border: `1.6px solid ${HA.brown}`, borderRadius: 100,
          padding: '4px 12px', boxShadow: `2px 3px 0 ${HA.brown}`,
        }}>0:18</div>
      </div>

      <HAEyebrow color={HA.terra} >Question 2 / 5 · Géographie</HAEyebrow>
      <HATitle size={26} style={{ marginTop: 14 }}>
        Quelle organisation fournit l'aide alimentaire à <i style={{ color: HA.terra, fontFamily: haSerif }}>plus de 100 M</i> de personnes&nbsp;?
      </HATitle>

      <div style={{ marginTop: 22, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {[
          { l: 'A', t: 'Programme Alimentaire Mondial', bg: HA.yellowBg, br: HA.saffron },
          { l: 'B', t: 'Médecins Sans Frontières',      bg: HA.greenBg,  br: HA.green   },
          { l: 'C', t: 'UNICEF',                         bg: HA.blueBg,   br: HA.blue    },
          { l: 'D', t: 'Croix-Rouge',                    bg: HA.redBg,    br: HA.red     },
        ].map(o => (
          <div key={o.l} style={{
            background: o.bg, border: `2px solid ${o.br}`, borderRadius: 14,
            padding: '14px 14px', display: 'flex', alignItems: 'center', gap: 12,
            boxShadow: `3px 4px 0 ${HA.brown}`,
          }}>
            <div style={{
              width: 32, height: 32, borderRadius: 8, background: HA.cream,
              border: `1.5px solid ${HA.brown}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontFamily: haSerif, fontWeight: 700, fontSize: 16, color: HA.brown,
            }}>{o.l}</div>
            <div style={{ fontSize: 14.5, fontWeight: 500, color: HA.brown }}>{o.t}</div>
          </div>
        ))}
      </div>

      <div style={{ flex: 1 }}/>

      {/* Sponsored bottom strip */}
      <div style={{
        background: `linear-gradient(90deg, ${HA.saffron}, ${HA.yellow})`,
        color: HA.brown, padding: '12px 14px', borderRadius: 14,
        border: `1.8px solid ${HA.brownSoft}`,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        marginTop: 12,
      }}>
        <div>
          <div style={{ fontSize: 9.5, letterSpacing: '0.16em', fontWeight: 700, opacity: .7 }}>✦ PUB · UNICEF</div>
          <div style={{ fontSize: 13.5, fontWeight: 600, marginTop: 2 }}>+0,003 € reversés à ton ONG</div>
        </div>
        <div style={{ fontFamily: haSerif, fontSize: 22, fontWeight: 700 }}>€</div>
      </div>
    </HAShell>
  );
}

// ──────────────────────────────────────────────────────────────────────────
// 10) RESULT — merci screen after the quiz
// ──────────────────────────────────────────────────────────────────────────
function ScreenResult() {
  return (
    <HAShell pad="56px 22px 28px">
      {/* glow halo */}
      <div style={{
        position: 'absolute', top: 80, left: '50%', transform: 'translateX(-50%)',
        width: 280, height: 280, borderRadius: '50%',
        background: `radial-gradient(circle, rgba(232,160,32,.28) 0%, transparent 65%)`,
        pointerEvents: 'none',
      }}/>

      <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
        <HAEyebrow>Quiz terminé</HAEyebrow>
        {/* big smile face — pulled from the scroll animation */}
        <svg width="120" height="120" viewBox="0 0 108 108" style={{ marginTop: 8 }}>
          <path d="M13 50Q15 17 54 9Q93 17 95 50" fill={HA.brownSoft}/>
          <circle cx="54" cy="62" r="43" fill={HA.skinL} stroke={HA.brownSoft} strokeWidth="2.5"/>
          <ellipse cx="10" cy="64" rx="7" ry="9" fill={HA.skin} stroke={HA.brownSoft} strokeWidth="2"/>
          <ellipse cx="98" cy="64" rx="7" ry="9" fill={HA.skin} stroke={HA.brownSoft} strokeWidth="2"/>
          <path d="M37 55Q42 50 47 55" stroke={HA.brownSoft} strokeWidth="2.4" fill="none" strokeLinecap="round"/>
          <path d="M61 55Q66 50 71 55" stroke={HA.brownSoft} strokeWidth="2.4" fill="none" strokeLinecap="round"/>
          <ellipse cx="33" cy="70" rx="8" ry="5" fill="#E88060" opacity=".35"/>
          <ellipse cx="75" cy="70" rx="8" ry="5" fill="#E88060" opacity=".35"/>
          <path d="M33 78Q54 97 75 78" stroke={HA.brownSoft} strokeWidth="3" fill="none" strokeLinecap="round"/>
        </svg>

        <div style={{
          fontFamily: haSerif, fontSize: 64, color: HA.terra, lineHeight: 1,
          letterSpacing: '-0.02em', marginTop: 4,
        }}>Merci.</div>

        <div style={{ fontSize: 14, color: HA.brown, textAlign: 'center', maxWidth: 280, lineHeight: 1.5, marginTop: 4 }}>
          4 bonnes réponses sur 5 — ton quiz vient de générer&nbsp;:
        </div>
      </div>

      {/* Impact summary card */}
      <div style={{
        marginTop: 20, position: 'relative', zIndex: 1,
        background: HA.cream, border: `2.4px solid ${HA.brown}`, borderRadius: 18,
        boxShadow: `4px 5px 0 ${HA.brown}`, padding: 18,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{
            width: 56, height: 56, flexShrink: 0, background: HA.sand, borderRadius: 12,
            border: `1.8px solid ${HA.brown}`, display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}><MetaRice size={44}/></div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 11, color: HA.terra, fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase' }}>PAM · Corne de l'Afrique</div>
            <div style={{ fontFamily: haSerif, fontSize: 28, color: HA.brown, lineHeight: 1.1, marginTop: 4 }}>
              <i style={{ color: HA.terra }}>80 g</i> de riz
            </div>
            <div style={{ fontSize: 12, color: HA.mu, marginTop: 2 }}>≈ une ration pour un enfant aujourd'hui</div>
          </div>
        </div>

        <div style={{ height: 1.5, background: 'rgba(44,26,14,.1)', margin: '14px 0 12px' }}/>

        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          {[
            { l: 'Revenu pub',    v: '0,015 €' },
            { l: 'Bonne(s) rép.', v: '4 / 5' },
            { l: 'Série',         v: '🔥 8 j' },
          ].map(s => (
            <div key={s.l} style={{ textAlign: 'center' }}>
              <div style={{ fontFamily: haSerif, fontSize: 18, color: HA.brown, fontWeight: 700 }}>{s.v}</div>
              <div style={{ fontSize: 10, color: HA.mu, letterSpacing: '0.06em', textTransform: 'uppercase', marginTop: 2 }}>{s.l}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ flex: 1 }}/>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, position: 'relative', zIndex: 1 }}>
        <HAButton>Voir mon impact</HAButton>
        <div style={{
          textAlign: 'center', fontSize: 13, color: HA.terra, fontWeight: 600, padding: 8,
        }}>Partager — invite un ami à jouer</div>
      </div>
    </HAShell>
  );
}

// ──────────────────────────────────────────────────────────────────────────
// 11) PROFILE / IMPACT
// ──────────────────────────────────────────────────────────────────────────
function ScreenProfile() {
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', background: HA.sand, fontFamily: haFont, color: HA.brown }}>
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: 0.045, backgroundImage: NOISE_URL }}/>
      <div style={{ flex: 1, overflow: 'auto', position: 'relative', zIndex: 1, padding: '56px 22px 18px' }}>

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontFamily: haSerif, fontSize: 22, letterSpacing: '-0.01em' }}>Mon impact</div>
          <div style={{ fontSize: 18, color: HA.brown }}>⚙</div>
        </div>

        {/* Avatar + name */}
        <div style={{ marginTop: 22, display: 'flex', gap: 14, alignItems: 'center' }}>
          <div style={{
            width: 64, height: 64, borderRadius: '50%',
            background: HA.skinL, border: `2.2px solid ${HA.brown}`,
            boxShadow: `2px 3px 0 ${HA.brown}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: haSerif, fontSize: 26, color: HA.brown, fontWeight: 700,
          }}>C</div>
          <div>
            <div style={{ fontFamily: haSerif, fontSize: 22 }}>Célestine</div>
            <div style={{ fontSize: 12.5, color: HA.mu }}>Membre depuis mars · 47 quiz joués</div>
          </div>
        </div>

        {/* Big impact total — saffron number */}
        <div style={{ marginTop: 26, textAlign: 'center' }}>
          <HAEyebrow>Ton impact cumulé</HAEyebrow>
          <div style={{
            fontFamily: haSerif, fontSize: 56, color: HA.saffron, lineHeight: 1,
            marginTop: 6, letterSpacing: '-0.02em', textShadow: `2px 3px 0 rgba(196,98,45,.15)`,
          }}>4,82 €</div>
          <div style={{ fontSize: 12, color: HA.mu, marginTop: 4 }}>générés via tes quiz depuis mars</div>
        </div>

        {/* Concrete impact grid */}
        <div style={{ marginTop: 22, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {[
            { meta: <MetaRice size={36}/>,    big: '1,2 kg', sub: 'de riz · PAM' },
            { meta: <MetaWater size={36}/>,   big: '14 L',   sub: 'd\'eau · UNICEF' },
            { meta: <MetaPill size={36}/>,    big: '6',      sub: 'consultations · MSF' },
            { meta: <MetaShelter size={36}/>, big: '0,3',    sub: 'tente · HCR' },
          ].map((s, i) => (
            <div key={i} style={{
              background: HA.card, border: `2px solid ${HA.brown}`, borderRadius: 14,
              boxShadow: `3px 4px 0 ${HA.brown}`, padding: 12,
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>{s.meta}</div>
              </div>
              <div style={{ fontFamily: haSerif, fontSize: 22, color: HA.brown, marginTop: 4, letterSpacing: '-0.01em' }}>
                <i style={{ color: HA.terra }}>{s.big}</i>
              </div>
              <div style={{ fontSize: 11.5, color: HA.mu, marginTop: 2 }}>{s.sub}</div>
            </div>
          ))}
        </div>

        {/* Settings list */}
        <div style={{ marginTop: 22 }}>
          <HAEyebrow>Réglages</HAEyebrow>
          <div style={{ marginTop: 10, background: HA.card, border: `1.8px solid ${HA.brown}`, borderRadius: 14, boxShadow: `3px 4px 0 ${HA.brown}`, overflow: 'hidden' }}>
            {[
              { l: 'Mon ONG', r: 'PAM' },
              { l: 'Ma cause', r: 'Corne de l\'Afrique' },
              { l: 'Mes thèmes', r: '3 choisis' },
              { l: 'Notifications', r: 'Tous les jours' },
              { l: 'Compte', r: 'Invité' },
            ].map((it, i, arr) => (
              <div key={it.l} style={{
                padding: '13px 14px', display: 'flex', justifyContent: 'space-between',
                borderBottom: i < arr.length - 1 ? `1px solid rgba(44,26,14,.08)` : 'none',
                fontSize: 14,
              }}>
                <div>{it.l}</div>
                <div style={{ color: HA.terra, fontWeight: 600 }}>{it.r} ›</div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ marginTop: 16, fontSize: 12, color: HA.mu, textAlign: 'center' }}>
          Se déconnecter
        </div>

        <div style={{ height: 6 }}/>
      </div>
      <HATabBar active="me"/>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────
// 12) ONG DETAIL — community impact for the selected ONG
// ──────────────────────────────────────────────────────────────────────────
function ScreenOngDetail() {
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', background: HA.sand, fontFamily: haFont, color: HA.brown }}>
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: 0.045, backgroundImage: NOISE_URL }}/>
      <div style={{ flex: 1, overflow: 'auto', position: 'relative', zIndex: 1, padding: '56px 22px 18px' }}>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: 16, color: HA.brown }}>← Causes</div>
          <div style={{ fontSize: 18, color: HA.brown }}>⌄</div>
        </div>

        <div style={{ marginTop: 18, display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{
            width: 72, height: 72, background: HA.cream, borderRadius: 16,
            border: `2.2px solid ${HA.brown}`, boxShadow: `3px 4px 0 ${HA.brown}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}><MetaRice size={56}/></div>
          <div style={{ flex: 1 }}>
            <HAEyebrow>Programme Alimentaire Mondial</HAEyebrow>
            <div style={{ fontFamily: haSerif, fontSize: 30, marginTop: 2, lineHeight: 1, letterSpacing: '-0.01em' }}>PAM</div>
            <div style={{ fontSize: 12, color: HA.mu, marginTop: 4 }}>Onu · Rome, Italie</div>
          </div>
        </div>

        {/* Community total */}
        <div style={{
          marginTop: 22, background: HA.cream, border: `2.4px solid ${HA.brown}`,
          borderRadius: 18, boxShadow: `4px 5px 0 ${HA.brown}`, padding: 16,
        }}>
          <HAEyebrow>Reversé par la communauté</HAEyebrow>
          <div style={{ fontFamily: haSerif, fontSize: 40, color: HA.saffron, lineHeight: 1, marginTop: 6, letterSpacing: '-0.02em' }}>
            842 130 €
          </div>
          <div style={{ fontSize: 12, color: HA.mu, marginTop: 4 }}>≈ 10,5 millions de rations cette année</div>

          {/* tiny sparkline */}
          <svg viewBox="0 0 280 60" width="100%" height="60" style={{ marginTop: 10 }}>
            <path d="M0 50 L20 45 L40 48 L60 38 L80 40 L100 28 L120 30 L140 22 L160 24 L180 16 L200 18 L220 12 L240 10 L260 6 L280 4"
              stroke={HA.terra} strokeWidth="2.2" fill="none" strokeLinecap="round"/>
            <path d="M0 50 L20 45 L40 48 L60 38 L80 40 L100 28 L120 30 L140 22 L160 24 L180 16 L200 18 L220 12 L240 10 L260 6 L280 4 L280 60 L0 60 Z"
              fill="url(#g1)" opacity=".25"/>
            <defs>
              <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={HA.saffron}/>
                <stop offset="100%" stopColor={HA.saffron} stopOpacity="0"/>
              </linearGradient>
            </defs>
          </svg>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: HA.mu }}>
            <span>Jan</span><span>Mar</span><span>Mai</span><span>Juil</span><span>Aujourd'hui</span>
          </div>
        </div>

        {/* Causes list */}
        <div style={{ marginTop: 22 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <HAEyebrow>Causes actives</HAEyebrow>
            <div style={{ fontSize: 11, color: HA.mu }}>3 en cours</div>
          </div>
          <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[
              { n: 'Corne de l\'Afrique', pct: 64, tag: 'URGENCE',       on: true  },
              { n: 'Yémen',                pct: 38, tag: 'CRISE',         on: false },
              { n: 'Sahel',                pct: 22, tag: 'LONG TERME',    on: false },
            ].map(c => (
              <div key={c.n} style={{
                background: c.on ? HA.cream : HA.card,
                border: `1.8px solid ${c.on ? HA.terra : HA.brown}`,
                borderRadius: 14, boxShadow: `3px 4px 0 ${c.on ? HA.terra : HA.brown}`, padding: 12,
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <div style={{ fontFamily: haSerif, fontSize: 16, fontWeight: 700 }}>{c.n}</div>
                  <div style={{ fontSize: 9.5, letterSpacing: '0.12em', color: HA.terra, fontWeight: 700 }}>{c.tag}</div>
                </div>
                <div style={{ marginTop: 6, height: 6, background: HA.sand, border: `1px solid rgba(44,26,14,.15)`, borderRadius: 3, overflow: 'hidden' }}>
                  <div style={{ width: c.pct + '%', height: '100%', background: HA.saffron }}/>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, color: HA.mu, marginTop: 4 }}>
                  <span>{c.pct}% de l'objectif annuel</span>
                  {c.on && <span style={{ color: HA.terra, fontWeight: 600 }}>● Ta cause</span>}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ marginTop: 18 }}>
          <HAButton variant="ghost">Visiter le site du PAM ↗</HAButton>
        </div>

        <div style={{ height: 6 }}/>
      </div>
      <HATabBar active="causes"/>
    </div>
  );
}

Object.assign(window, {
  ScreenHome, ScreenQuiz, ScreenResult, ScreenProfile, ScreenOngDetail, HATabBar,
});
