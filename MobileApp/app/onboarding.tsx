import { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, Pressable, ActivityIndicator, ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { G, Ellipse, Text as SvgText } from 'react-native-svg';
import { authApi, preferencesApi, quizApi, ongApi } from '../services/api';
import { saveToken, saveUser, getToken } from '../services/storage';
import { HA, haFonts, haShadow } from '../theme/ha';
import {
  HAShell, HALogo, HAButton, HAEyebrow, HATitle, Italic,
  HAErrorBanner, HAPill, ProgressDots, StampIcon,
} from '../components/ha';
import { MetaphorIcon } from '../components/ha/Metaphors';

// Onboarding boards 02-05 from the design bundle.
// Flow : welcome → ong (choix ONG) → cause (choix cause sous l'ONG) → themes.

type Theme = { id: number; name: string; icon: string | null };
type Cause = { id: number; name: string; description: string | null };
type Ong = {
  id: number;
  name: string;
  shortName: string;
  logoUrl: string | null;
  description: string | null;
  website: string | null;
  donationUrl: string | null;
  metaphorType: string;
  metaphorLabelSingular: string;
  metaphorLabelPlural: string;
  activeCauses: Cause[];
};

type Step = 'welcome' | 'ong' | 'cause' | 'themes';

// First glyph of the theme name — used inside the chip's stamp icon.
// Stays diacritic-friendly (Économie → É) and visually consistent with the
// design's tiny serif stamps.
function themeGlyph(name: string): string {
  return name.trim().charAt(0).toUpperCase() || '·';
}

export default function Onboarding() {
  const router = useRouter();

  const [step, setStep] = useState<Step>('welcome');
  const [bootLoading, setBootLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [themes, setThemes] = useState<Theme[]>([]);
  const [ongs, setOngs] = useState<Ong[]>([]);
  const [selectedOngId, setSelectedOngId] = useState<number | null>(null);
  const [selectedCauseId, setSelectedCauseId] = useState<number | null>(null);
  const [selectedThemes, setSelectedThemes] = useState<number[]>([]);

  const loadData = async () => {
    const [t, o] = await Promise.all([quizApi.getThemes(), ongApi.getAll()]);
    setThemes(t);
    setOngs(o);
  };

  // Reprend là où le compte en est : accueil si les préférences existent, sinon choix de l'ONG.
  const resume = async () => {
    const prefs = await preferencesApi.get();
    const hasPrefs = (prefs.themeIds?.length ?? 0) > 0 || prefs.cause;
    if (hasPrefs) {
      router.replace('/(tabs)');
      return;
    }
    await loadData();
    setStep('ong');
  };

  useEffect(() => {
    (async () => {
      try {
        if (await getToken()) await resume();
      } catch (e: any) {
        // Token invalide / réseau KO → on laisse l'user repartir du welcome
        setError(e.message ?? 'Impossible de charger.');
      } finally {
        setBootLoading(false);
      }
    })();
  }, []);

  const handleStart = async () => {
    setError(null);
    setBusy(true);
    try {
      // Ne crée un invité que s'il n'y a pas déjà un compte : sinon, réessayer après une
      // coupure réseau remplaçait le compte existant par un nouveau, vide.
      if (!(await getToken())) {
        const data = await authApi.guest();
        await saveToken(data.token);
        await saveUser({ id: data.userId, isGuest: true, guestToken: data.guestToken });
      }
      await resume();
    } catch (e: any) {
      setError(e.message ?? 'Impossible de démarrer.');
    } finally {
      setBusy(false);
    }
  };

  const handleOngNext = () => {
    if (selectedOngId === null) { setError('Choisis une ONG.'); return; }
    setSelectedCauseId(null);
    setError(null);
    setStep('cause');
  };

  const handleCauseNext = () => {
    if (selectedCauseId === null) { setError('Choisis une cause.'); return; }
    setError(null);
    setStep('themes');
  };

  const toggleTheme = (id: number) => {
    setSelectedThemes(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleFinish = async () => {
    if (selectedThemes.length === 0) { setError('Choisis au moins un thème.'); return; }
    setError(null);
    setBusy(true);
    try {
      await preferencesApi.set(selectedThemes, selectedCauseId);
      router.replace('/(tabs)');
    } catch (e: any) {
      setError(e.message ?? 'Impossible de sauvegarder.');
    } finally {
      setBusy(false);
    }
  };

  if (bootLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: HA.sand, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={HA.terra}/>
      </View>
    );
  }

  // ── STEP WELCOME (board 02) ───────────────────────────────────────────────
  if (step === 'welcome') {
    return (
      <HAShell scroll>
        {/* Header — logo on the left, locale chip on the right */}
        <View style={styles.row}>
          <HALogo/>
          <Text style={{ fontSize: 12, color: HA.mu, fontFamily: haFonts.body }}>FR</Text>
        </View>

        {/* Hero illustration — tilted phone mock-up with coins falling around it */}
        <View style={styles.hero}>
          <View style={styles.heroGlow}/>
          <View style={styles.heroPhone}>
            <View style={styles.phoneNotch}/>
            <Text style={styles.phoneEyebrow}>QUIZ · GÉO</Text>
            <Text style={styles.phoneQuestion}>Quelle org. aide à plus de 100M de pers. ?</Text>
            <View style={[styles.phoneAnswer, { backgroundColor: HA.terra }]}>
              <Text style={[styles.phoneAnswerText, { color: '#fff' }]}>A. PAM ✓</Text>
            </View>
            <View style={[styles.phoneAnswer, { backgroundColor: HA.greenBg, borderColor: HA.green, borderWidth: 1 }]}>
              <Text style={styles.phoneAnswerText}>B. MSF</Text>
            </View>
            <View style={[styles.phoneAnswer, { backgroundColor: HA.blueBg, borderColor: HA.blue, borderWidth: 1 }]}>
              <Text style={styles.phoneAnswerText}>C. UNICEF</Text>
            </View>
            <View style={{ flex: 1 }}/>
            <View style={styles.phoneAdBanner}>
              <Text style={styles.phoneAdText}>✦ Un don généré</Text>
            </View>
          </View>

          {/* Falling coins SVG — pulled from screens-onboarding.jsx */}
          <Svg style={{ position: 'absolute', top: -10, right: 30 }} width={80} height={200} viewBox="0 0 80 200">
            {[{x:60,y:10,s:8},{x:40,y:60,s:6},{x:55,y:110,s:7},{x:35,y:160,s:5}].map((c, i) => (
              <G key={i} transform={`translate(${c.x}, ${c.y})`}>
                <Ellipse cx={0} cy={0} rx={c.s} ry={c.s*0.66} fill={HA.saffron} stroke="#8B5A0A" strokeWidth={0.8}/>
                <SvgText x={0} y={2} textAnchor="middle" fontFamily="serif" fontWeight="700" fontSize={c.s*0.95} fill="#7A4A05">€</SvgText>
              </G>
            ))}
          </Svg>
        </View>

        <HAEyebrow>Bienvenue</HAEyebrow>
        <HATitle size={34} style={{ marginTop: 6 }}>
          Tes <Italic>5 minutes</Italic> quotidiennes en impact humanitaire.
        </HATitle>

        <View style={styles.welcomePitch}>
          <Text style={styles.welcomePitchText}>
            Les revenus pub de tes quiz sont reversés à l'ONG de ton choix.
          </Text>
          <Text style={styles.welcomePitchAccent}>Tu joues. Elle agit.</Text>
        </View>

        <View style={{ flex: 1, minHeight: 20 }}/>

        {error && <View style={{ marginBottom: 12 }}><HAErrorBanner message={error}/></View>}

        <HAButton onPress={handleStart} loading={busy}>Commencer →</HAButton>
        <Pressable onPress={() => router.push('/auth')} disabled={busy} style={{ marginTop: 12 }}>
          <Text style={styles.linkCta}>J'ai déjà un compte</Text>
        </Pressable>
      </HAShell>
    );
  }

  // ── STEP ONG (board 03) ────────────────────────────────────────────────────
  if (step === 'ong') {
    return (
      <HAShell>
        <ProgressDots step={1} total={3}/>
        <HAEyebrow>Étape 1 / 3</HAEyebrow>
        <HATitle size={30} style={{ marginTop: 4 }}>
          Choisis ton <Italic>ONG</Italic>.
        </HATitle>
        <Text style={styles.subtitle}>Les revenus pub de tes parties lui seront reversés.</Text>

        {error && <View style={{ marginTop: 12 }}><HAErrorBanner message={error}/></View>}

        <ScrollView
          style={{ flex: 1, marginTop: 16 }}
          contentContainerStyle={{ gap: 12, paddingRight: 4, paddingBottom: 8 }}
          showsVerticalScrollIndicator={false}
        >
          {ongs.map(ong => {
            const on = selectedOngId === ong.id;
            return (
              <Pressable
                key={ong.id}
                onPress={() => setSelectedOngId(ong.id)}
                style={[
                  styles.ongCard,
                  {
                    backgroundColor: on ? HA.cream : HA.card,
                    borderColor: on ? HA.terra : HA.brown,
                  },
                  haShadow(on ? HA.terra : HA.brown),
                ]}
              >
                <View style={styles.ongIconBox}>
                  <MetaphorIcon type={ong.metaphorType} size={40}/>
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
                    <Text style={styles.ongShort}>{ong.shortName}</Text>
                    {on && <Text style={styles.ongChosen}>● CHOISIE</Text>}
                  </View>
                  <Text style={styles.ongName}>{ong.name}</Text>
                  <Text style={styles.ongMetaphor}>{ong.metaphorLabelPlural}</Text>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={{ marginTop: 12 }}>
          <HAButton onPress={handleOngNext}>Suivant →</HAButton>
        </View>
      </HAShell>
    );
  }

  // ── STEP CAUSE (board 04) ─────────────────────────────────────────────────
  if (step === 'cause') {
    const selectedOng = ongs.find(o => o.id === selectedOngId);
    return (
      <HAShell>
        <ProgressDots step={2} total={3}/>
        <Pressable onPress={() => setStep('ong')}>
          <Text style={styles.backLink}>← {selectedOng?.shortName ?? 'Retour'}</Text>
        </Pressable>
        <HAEyebrow>Étape 2 / 3</HAEyebrow>
        <HATitle size={28} style={{ marginTop: 4 }}>
          Quelle <Italic>crise</Italic> veux-tu soutenir ?
        </HATitle>
        <Text style={styles.subtitle}>
          Au sein de {selectedOng?.shortName ?? 'ton ONG'}. Tu pourras changer à tout moment.
        </Text>

        {error && <View style={{ marginTop: 12 }}><HAErrorBanner message={error}/></View>}

        <ScrollView
          style={{ flex: 1, marginTop: 16 }}
          contentContainerStyle={{ gap: 10, paddingRight: 4, paddingBottom: 8 }}
          showsVerticalScrollIndicator={false}
        >
          {selectedOng?.activeCauses.map(c => {
            const on = selectedCauseId === c.id;
            return (
              <Pressable
                key={c.id}
                onPress={() => setSelectedCauseId(c.id)}
                style={[
                  styles.causeCard,
                  {
                    backgroundColor: on ? HA.cream : HA.card,
                    borderColor: on ? HA.terra : HA.brown,
                  },
                  haShadow(on ? HA.terra : HA.brown),
                ]}
              >
                <View style={styles.causeHeader}>
                  <Text style={styles.causeName}>{c.name}</Text>
                  <HAPill>Active</HAPill>
                </View>
                {c.description && (
                  <Text style={styles.causeDesc}>{c.description}</Text>
                )}
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={{ marginTop: 12, flexDirection: 'row', gap: 10 }}>
          <HAButton variant="ghost" full={false} style={{ flex: 1 }} onPress={() => setStep('ong')}>Retour</HAButton>
          <HAButton full={false} style={{ flex: 1.4 }} onPress={handleCauseNext}>Suivant →</HAButton>
        </View>
      </HAShell>
    );
  }

  // ── STEP THEMES (board 05) ────────────────────────────────────────────────
  return (
    <HAShell>
      <ProgressDots step={3} total={3}/>
      <HAEyebrow>Étape 3 / 3</HAEyebrow>
      <HATitle size={30} style={{ marginTop: 4 }}>
        Tes <Italic>thèmes</Italic> préférés ?
      </HATitle>
      <Text style={styles.subtitle}>
        On te proposera des quiz sur ces sujets. Choisis-en plusieurs.
      </Text>

      {error && <View style={{ marginTop: 12 }}><HAErrorBanner message={error}/></View>}

      <ScrollView
        style={{ flex: 1, marginTop: 18 }}
        contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 8 }}
        showsVerticalScrollIndicator={false}
      >
        {themes.map(t => {
          const on = selectedThemes.includes(t.id);
          const stampColor = on ? HA.terra : HA.brown;
          return (
            <Pressable
              key={t.id}
              onPress={() => toggleTheme(t.id)}
              style={[
                styles.chip,
                {
                  backgroundColor: on ? HA.terra : HA.card,
                  borderColor: on ? HA.terra : HA.brown,
                },
                haShadow(on ? 'rgba(196,98,45,0.4)' : HA.brown, 2, 3),
              ]}
            >
              <View style={{
                width: 22, height: 22, borderRadius: 11,
                backgroundColor: on ? HA.cream : HA.sand,
                borderWidth: 1.2, borderColor: on ? HA.cream : HA.brown,
                alignItems: 'center', justifyContent: 'center',
              }}>
                <Text style={{
                  fontFamily: haFonts.serif, fontWeight: '700', fontSize: 12,
                  color: stampColor,
                }}>{themeGlyph(t.name)}</Text>
              </View>
              <Text style={{
                fontSize: 13.5, fontWeight: '500',
                color: on ? HA.cream : HA.brown, fontFamily: haFonts.body,
              }}>{t.name}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <Text style={{
        fontSize: 12.5, color: HA.mu, textAlign: 'center',
        marginTop: 10, fontFamily: haFonts.body,
      }}>
        {selectedThemes.length} thème{selectedThemes.length > 1 ? 's' : ''} choisi{selectedThemes.length > 1 ? 's' : ''}
      </Text>

      <View style={{ marginTop: 8 }}>
        <HAButton onPress={handleFinish} loading={busy}>Terminer →</HAButton>
      </View>
      <Pressable onPress={() => setStep('cause')} disabled={busy} style={{ marginTop: 8 }}>
        <Text style={styles.linkCta}>Retour</Text>
      </Pressable>
    </HAShell>
  );
}

// Suppress unused-import warning on StampIcon when nothing surfaces it.
// (Kept available for future themed pills.)
void StampIcon;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },

  hero: {
    height: 240, marginVertical: 16, marginHorizontal: -10,
    alignItems: 'center', justifyContent: 'center', position: 'relative',
  },
  heroGlow: {
    position: 'absolute', width: 220, height: 220, borderRadius: 110,
    backgroundColor: 'rgba(232,160,32,0.18)',
  },
  heroPhone: {
    width: 132, height: 240, backgroundColor: HA.card,
    borderWidth: 2.4, borderColor: HA.brown, borderRadius: 22,
    padding: 10, transform: [{ rotate: '-4deg' }],
    ...haShadow(HA.brown),
  },
  phoneNotch: {
    height: 4, width: 36, backgroundColor: HA.brown, borderRadius: 3,
    alignSelf: 'center', marginBottom: 6,
  },
  phoneEyebrow: { fontSize: 6, letterSpacing: 1, color: HA.terra, fontWeight: '600', fontFamily: haFonts.body },
  phoneQuestion: { fontSize: 7, lineHeight: 10, color: HA.brown, marginTop: 2, fontFamily: haFonts.body },
  phoneAnswer: { borderRadius: 5, paddingVertical: 4, paddingHorizontal: 6, marginTop: 4 },
  phoneAnswerText: { fontSize: 6.5, fontWeight: '600', color: HA.brown, fontFamily: haFonts.body },
  phoneAdBanner: {
    backgroundColor: HA.saffron, borderRadius: 4,
    paddingVertical: 3, paddingHorizontal: 6, alignItems: 'center',
  },
  phoneAdText: { fontSize: 6, fontWeight: '600', color: HA.brown, fontFamily: haFonts.body },

  welcomePitch: {
    marginTop: 14, paddingVertical: 14, paddingHorizontal: 16,
    backgroundColor: HA.cream, borderRadius: 12,
    borderWidth: 1.6, borderColor: HA.terra, borderStyle: 'dashed',
  },
  welcomePitchText: { fontSize: 13.5, lineHeight: 21, color: HA.brownSoft, fontFamily: haFonts.body },
  welcomePitchAccent: {
    marginTop: 4, fontSize: 13.5, fontWeight: '700', color: HA.terra, fontFamily: haFonts.body,
  },

  linkCta: { textAlign: 'center', fontSize: 13, color: HA.terra, fontWeight: '600', fontFamily: haFonts.body },

  subtitle: { fontSize: 13.5, color: HA.mu, marginTop: 6, lineHeight: 20, fontFamily: haFonts.body },

  ongCard: {
    flexDirection: 'row', gap: 12, alignItems: 'center',
    paddingVertical: 12, paddingHorizontal: 14,
    borderWidth: 2, borderRadius: 14,
  },
  ongIconBox: {
    width: 52, height: 52, backgroundColor: HA.sand,
    borderRadius: 10, borderWidth: 1.5, borderColor: HA.brown,
    alignItems: 'center', justifyContent: 'center',
  },
  ongShort: { fontFamily: haFonts.serif, fontWeight: '700', fontSize: 17, color: HA.brown, letterSpacing: -0.1 },
  ongChosen: { fontSize: 10, color: HA.terra, fontWeight: '600', letterSpacing: 1, fontFamily: haFonts.body },
  ongName: { fontSize: 11.5, color: HA.mu, marginTop: 1, fontFamily: haFonts.body },
  ongMetaphor: { fontSize: 11, color: HA.terra, marginTop: 4, fontWeight: '600', fontFamily: haFonts.body },

  causeCard: {
    paddingVertical: 12, paddingHorizontal: 14,
    borderWidth: 2, borderRadius: 14,
  },
  causeHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10,
  },
  causeName: { fontFamily: haFonts.serif, fontWeight: '700', fontSize: 16, color: HA.brown, flex: 1 },
  causeDesc: { fontSize: 12.5, color: HA.mu, marginTop: 4, lineHeight: 19, fontFamily: haFonts.body },

  backLink: { fontSize: 13, color: HA.terra, fontWeight: '600', marginBottom: 4, fontFamily: haFonts.body },

  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingVertical: 9, paddingLeft: 9, paddingRight: 14,
    borderRadius: 100, borderWidth: 1.6,
  },
});
