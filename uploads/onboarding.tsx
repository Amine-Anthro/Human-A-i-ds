import { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ActivityIndicator, ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { authApi, preferencesApi, quizApi, ongApi } from '../services/api';
import { saveToken, saveUser, getToken } from '../services/storage';

// ── Types (alignés sur les DTOs backend) ──────────────────────────────────────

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

// Flow : welcome → ong (choix ONG) → cause (choix cause sous l'ONG) → themes
type Step = 'welcome' | 'ong' | 'cause' | 'themes';

// Émoji d'illustration par type de métaphore (côté front uniquement)
const METAPHOR_EMOJI: Record<string, string> = {
  pills: '💊',
  water: '💧',
  letters: '✉️',
  rice: '🌾',
  shelter: '🏕️',
};

// ── Composant principal ───────────────────────────────────────────────────────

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

  // Au mount :
  //  - Pas de token → on reste sur welcome, guest sera créé au clic "Commencer"
  //  - Token + prefs déjà set → skip l'onboarding
  //  - Token + prefs vides → reprendre directement à l'étape ong
  useEffect(() => {
    (async () => {
      const token = await getToken();
      if (!token) {
        setBootLoading(false);
        return;
      }
      try {
        const prefs = await preferencesApi.get();
        const hasPrefs = (prefs.themeIds?.length ?? 0) > 0 || prefs.cause;
        if (hasPrefs) {
          router.replace('/(tabs)');
          return;
        }
        await loadData();
        setStep('ong');
      } catch {
        // Token invalide / réseau KO → on laisse l'user repartir du welcome
      } finally {
        setBootLoading(false);
      }
    })();
  }, []);

  // Charge thèmes + ONGs en parallèle (appelé après auth réussie)
  const loadData = async () => {
    const [t, o] = await Promise.all([quizApi.getThemes(), ongApi.getAll()]);
    setThemes(t);
    setOngs(o);
  };

  // Step welcome : "Commencer" crée un compte invité silencieusement,
  // ce qui authentifie l'app et permet ensuite de fetch thèmes/ONGs + save prefs.
  const handleStart = async () => {
    setError(null);
    setBusy(true);
    try {
      const data = await authApi.guest();
      await saveToken(data.token);
      await saveUser({ id: data.userId, isGuest: true, guestToken: data.guestToken });
      await loadData();
      setStep('ong');
    } catch (e: any) {
      setError(e.message ?? 'Impossible de démarrer.');
    } finally {
      setBusy(false);
    }
  };

  // Step ong : user choisit une ONG, puis passe au choix de la cause
  const handleOngNext = () => {
    if (selectedOngId === null) {
      setError('Choisis une ONG.');
      return;
    }
    // Si l'user change d'ONG, on réinitialise la cause pour éviter un mismatch
    setSelectedCauseId(null);
    setError(null);
    setStep('cause');
  };

  const handleCauseNext = () => {
    if (selectedCauseId === null) {
      setError('Choisis une cause.');
      return;
    }
    setError(null);
    setStep('themes');
  };

  const toggleTheme = (id: number) => {
    setSelectedThemes(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  // Step themes : valide la sélection, push les prefs au backend, puis va aux tabs
  const handleFinish = async () => {
    if (selectedThemes.length === 0) {
      setError('Choisis au moins un thème.');
      return;
    }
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
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#2e7d32" />
      </View>
    );
  }

  // ── STEP WELCOME ────────────────────────────────────────────────────────────
  if (step === 'welcome') {
    return (
      <View style={styles.container}>
        <View style={styles.welcomeBlock}>
          <Text style={styles.title}>Bienvenue</Text>
          <Text style={styles.subtitle}>
            Transforme tes 5 minutes quotidiennes en impact humanitaire.
          </Text>
          <View style={styles.welcomePitch}>
            <Text style={styles.welcomePitchText}>
              Les revenus générés par la publicité sont reversés à l'ONG de ton choix.
              Tu joues, elle agit.
            </Text>
          </View>
        </View>

        {error && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{error}</Text>
          </View>
        )}

        <TouchableOpacity
          style={[styles.btnPrimary, busy && styles.btnDisabled]}
          onPress={handleStart}
          disabled={busy}
        >
          {busy
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.btnPrimaryText}>Commencer</Text>
          }
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.push('/auth')} disabled={busy}>
          <Text style={styles.link}>J'ai déjà un compte</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ── STEP ONG ────────────────────────────────────────────────────────────────
  if (step === 'ong') {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Choisis ton ONG</Text>
        <Text style={styles.subtitle}>
          Tes défis quotidiens génèrent des revenus pub qui sont reversés à l'ONG que tu choisis ici.
        </Text>

        {error && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{error}</Text>
          </View>
        )}

        {ongs.map(ong => {
          const on = selectedOngId === ong.id;
          const emoji = METAPHOR_EMOJI[ong.metaphorType] ?? '🎯';
          return (
            <TouchableOpacity
              key={ong.id}
              onPress={() => setSelectedOngId(ong.id)}
              style={[styles.ongCard, on && styles.ongCardSelected]}
            >
              <View style={styles.ongHeader}>
                <Text style={[styles.ongShortName, on && styles.ongShortNameSelected]}>
                  {ong.shortName}
                </Text>
                <Text style={styles.ongMetaphor}>
                  {emoji} {ong.metaphorLabelPlural}
                </Text>
              </View>
              <Text style={styles.ongFullName}>{ong.name}</Text>
              {ong.description && (
                <Text style={styles.ongDescription}>{ong.description}</Text>
              )}
            </TouchableOpacity>
          );
        })}

        <TouchableOpacity style={styles.btnPrimary} onPress={handleOngNext}>
          <Text style={styles.btnPrimaryText}>Suivant</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  // ── STEP CAUSE ──────────────────────────────────────────────────────────────
  if (step === 'cause') {
    const selectedOng = ongs.find(o => o.id === selectedOngId);
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Choisis une cause</Text>
        <Text style={styles.subtitle}>
          Au sein de {selectedOng?.shortName ?? 'ton ONG'}, quelle crise veux-tu soutenir en priorité ?
        </Text>

        {error && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{error}</Text>
          </View>
        )}

        {selectedOng?.activeCauses.map(cause => {
          const on = selectedCauseId === cause.id;
          return (
            <TouchableOpacity
              key={cause.id}
              onPress={() => setSelectedCauseId(cause.id)}
              style={[styles.causeCard, on && styles.causeCardSelected]}
            >
              <Text style={[styles.causeName, on && styles.causeNameSelected]}>
                {cause.name}
              </Text>
              {cause.description && (
                <Text style={styles.causeDescription}>{cause.description}</Text>
              )}
            </TouchableOpacity>
          );
        })}

        <TouchableOpacity style={styles.btnPrimary} onPress={handleCauseNext}>
          <Text style={styles.btnPrimaryText}>Suivant</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => setStep('ong')}>
          <Text style={styles.link}>Retour</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  // ── STEP THEMES ─────────────────────────────────────────────────────────────
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Choisis tes thèmes</Text>
      <Text style={styles.subtitle}>
        On te proposera des quiz sur les sujets qui t'intéressent.
      </Text>

      {error && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorBannerText}>{error}</Text>
        </View>
      )}

      <View style={styles.chipsContainer}>
        {themes.map(t => {
          const on = selectedThemes.includes(t.id);
          return (
            <TouchableOpacity
              key={t.id}
              onPress={() => toggleTheme(t.id)}
              style={[styles.chip, on && styles.chipSelected]}
            >
              <Text style={[styles.chipText, on && styles.chipTextSelected]}>
                {t.icon ? `${t.icon} ` : ''}{t.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={styles.hint}>
        {selectedThemes.length} thème{selectedThemes.length > 1 ? 's' : ''} choisi{selectedThemes.length > 1 ? 's' : ''}
      </Text>

      <TouchableOpacity
        style={[styles.btnPrimary, busy && styles.btnDisabled]}
        onPress={handleFinish}
        disabled={busy}
      >
        {busy
          ? <ActivityIndicator color="#fff" />
          : <Text style={styles.btnPrimaryText}>Terminer</Text>
        }
      </TouchableOpacity>

      <TouchableOpacity onPress={() => setStep('cause')} disabled={busy}>
        <Text style={styles.link}>Retour</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  container: { padding: 24, gap: 14, flexGrow: 1 },

  welcomeBlock: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  welcomePitch: {
    backgroundColor: '#e8f5e9',
    borderRadius: 10,
    padding: 14,
    marginTop: 8,
  },
  welcomePitchText: {
    color: '#1b5e20',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },

  title: { fontSize: 26, fontWeight: 'bold', marginBottom: 2, textAlign: 'center' },
  subtitle: { fontSize: 15, color: '#666', textAlign: 'center' },
  hint: { fontSize: 13, color: '#666', textAlign: 'center', marginTop: 4 },

  errorBanner: {
    backgroundColor: '#fdecea',
    borderLeftWidth: 4,
    borderLeftColor: '#c62828',
    padding: 12,
    borderRadius: 8,
  },
  errorBannerText: { color: '#c62828', fontSize: 14, fontWeight: '600' },

  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  chip: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#e0e0e0',
    backgroundColor: '#fff',
  },
  chipSelected: {
    backgroundColor: '#2e7d32',
    borderColor: '#2e7d32',
  },
  chipText: { fontSize: 14, color: '#333', fontWeight: '500' },
  chipTextSelected: { color: '#fff' },

  ongCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1.5,
    borderColor: '#e0e0e0',
    gap: 4,
  },
  ongCardSelected: {
    borderColor: '#2e7d32',
    backgroundColor: '#e8f5e9',
  },
  ongHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ongShortName: { fontSize: 18, fontWeight: '700', color: '#1a1a1a' },
  ongShortNameSelected: { color: '#2e7d32' },
  ongMetaphor: { fontSize: 13, color: '#2e7d32', fontWeight: '600' },
  ongFullName: { fontSize: 13, color: '#333', fontWeight: '500' },
  ongDescription: { fontSize: 13, color: '#666', marginTop: 4, lineHeight: 18 },

  causeCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1.5,
    borderColor: '#e0e0e0',
  },
  causeCardSelected: {
    borderColor: '#2e7d32',
    backgroundColor: '#e8f5e9',
  },
  causeName: { fontSize: 15, fontWeight: '600', color: '#1a1a1a' },
  causeNameSelected: { color: '#2e7d32' },
  causeDescription: { fontSize: 13, color: '#666', marginTop: 4 },

  btnPrimary: {
    backgroundColor: '#2e7d32',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 8,
  },
  btnDisabled: { backgroundColor: '#bbb' },
  btnPrimaryText: { color: '#fff', fontWeight: '700', fontSize: 15 },

  link: {
    color: '#2e7d32',
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 4,
  },
});
