import { useCallback, useState } from 'react';
import {
  View, Text, StyleSheet, Pressable,
  ActivityIndicator, ScrollView, RefreshControl,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { ongApi, preferencesApi } from '../../services/api';
import { formatEuros } from '../../services/format';
import { HA, haFonts, haShadow } from '../../theme/ha';
import {
  HAEyebrow, HATitle, Italic, HAButton, HAPill, HAErrorBanner,
  useScreenPadding,
} from '../../components/ha';
import { MetaphorIcon, ImpactSparkline } from '../../components/ha/Metaphors';

// Causes tab — combines board 12 (ONG detail with sparkline) when the user has
// a cause selected, and the edit flow (boards 03 + 04) when they're changing.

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
type OngContributions = {
  totalEuros: number;
  history: { year: number; month: number; totalEuros: number }[]; // plus récent d'abord
};
type CurrentPref = {
  themeIds: number[];
  cause: { id: number; name: string; ongId: number; ongName: string } | null;
};

type Mode = 'view' | 'ong' | 'cause';

const MONTHS = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];

export default function OngScreen() {
  const screenPadding = useScreenPadding();
  const [mode, setMode] = useState<Mode>('view');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [pref, setPref] = useState<CurrentPref | null>(null);
  const [ongs, setOngs] = useState<Ong[]>([]);
  const [community, setCommunity] = useState<OngContributions | null>(null);
  const [selectedOngId, setSelectedOngId] = useState<number | null>(null);
  const [selectedCauseId, setSelectedCauseId] = useState<number | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [p, o]: [CurrentPref, Ong[]] = await Promise.all([preferencesApi.get(), ongApi.getAll()]);
      setPref(p);
      setOngs(o);
      // Total de TOUS les utilisateurs pour cette ONG (secondaire : l'écran s'affiche sans)
      setCommunity(p.cause ? await ongApi.getContributions(p.cause.ongId).catch(() => null) : null);
    } catch (e: any) {
      setError(e.message ?? 'Impossible de charger.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { fetchAll(); }, [fetchAll]));

  const onRefresh = () => { setRefreshing(true); fetchAll(); };

  const startEditing = () => {
    setSelectedOngId(pref?.cause?.ongId ?? null);
    setSelectedCauseId(pref?.cause?.id ?? null);
    setError(null);
    setMode('ong');
  };

  const cancelEditing = () => {
    setError(null);
    setMode('view');
  };

  const handleOngNext = () => {
    if (selectedOngId === null) { setError('Choisis une ONG.'); return; }
    const currentOng = ongs.find(o => o.id === selectedOngId);
    const causeStillValid = currentOng?.activeCauses.some(c => c.id === selectedCauseId);
    if (!causeStillValid) setSelectedCauseId(null);
    setError(null);
    setMode('cause');
  };

  const handleSave = async () => {
    // Sans les préférences actuelles, on effacerait les thèmes choisis par l'utilisateur
    if (!pref) return;
    if (selectedCauseId === null) { setError('Choisis une cause.'); return; }
    setError(null);
    setSaving(true);
    try {
      await preferencesApi.set(pref.themeIds, selectedCauseId);
      await fetchAll();
      setMode('view');
    } catch (e: any) {
      setError(e.message ?? 'Impossible de sauvegarder.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: HA.sand, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={HA.terra}/>
      </View>
    );
  }

  // ── EDIT MODE: ONG SELECTION ──────────────────────────────────────────────
  if (mode === 'ong') {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: HA.sand }}
        contentContainerStyle={[screenPadding, { paddingBottom: 24 }]}
      >
        <HAEyebrow>Changer d'ONG</HAEyebrow>
        <HATitle size={28} style={{ marginTop: 4 }}>
          Choisis ton <Italic>ONG</Italic>.
        </HATitle>
        <Text style={styles.subtitle}>Les revenus pub de tes parties lui seront reversés.</Text>

        {error && <View style={{ marginTop: 12 }}><HAErrorBanner message={error}/></View>}

        <View style={{ marginTop: 16, gap: 12 }}>
          {ongs.map(o => {
            const on = selectedOngId === o.id;
            return (
              <Pressable
                key={o.id}
                onPress={() => setSelectedOngId(o.id)}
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
                  <MetaphorIcon type={o.metaphorType} size={40}/>
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
                    <Text style={styles.ongShort}>{o.shortName}</Text>
                    {on && <Text style={styles.ongChosen}>● CHOISIE</Text>}
                  </View>
                  <Text style={styles.ongName}>{o.name}</Text>
                  <Text style={styles.ongMetaphor}>{o.metaphorLabelPlural}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={{ marginTop: 16, flexDirection: 'row', gap: 10 }}>
          <HAButton variant="ghost" full={false} style={{ flex: 1 }} onPress={cancelEditing}>Annuler</HAButton>
          <HAButton full={false} style={{ flex: 1.4 }} onPress={handleOngNext}>Suivant →</HAButton>
        </View>
      </ScrollView>
    );
  }

  // ── EDIT MODE: CAUSE SELECTION ────────────────────────────────────────────
  if (mode === 'cause') {
    const selectedOng = ongs.find(o => o.id === selectedOngId);
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: HA.sand }}
        contentContainerStyle={[screenPadding, { paddingBottom: 24 }]}
      >
        <HAEyebrow>Changer de cause</HAEyebrow>
        <HATitle size={26} style={{ marginTop: 4 }}>
          Une <Italic>crise</Italic> à soutenir ?
        </HATitle>
        <Text style={styles.subtitle}>
          Au sein de {selectedOng?.shortName ?? 'ton ONG'}.
        </Text>

        {error && <View style={{ marginTop: 12 }}><HAErrorBanner message={error}/></View>}

        <View style={{ marginTop: 16, gap: 10 }}>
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
        </View>

        <View style={{ marginTop: 16, flexDirection: 'row', gap: 10 }}>
          <HAButton variant="ghost" full={false} style={{ flex: 1 }} onPress={() => setMode('ong')} disabled={saving}>Retour</HAButton>
          <HAButton full={false} style={{ flex: 1.4 }} onPress={handleSave} loading={saving}>Enregistrer</HAButton>
        </View>
      </ScrollView>
    );
  }

  // ── VIEW MODE — board 12 (ONG detail) ─────────────────────────────────────
  const currentOng = pref?.cause ? ongs.find(o => o.id === pref.cause!.ongId) : null;
  const months = [...(community?.history ?? [])].reverse();

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: HA.sand }}
      contentContainerStyle={[screenPadding, { paddingBottom: 24 }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh}/>}
    >
      {error && <View style={{ marginBottom: 12 }}><HAErrorBanner message={error}/></View>}

      {pref?.cause && currentOng ? (
        <>
          {/* ONG header */}
          <View style={styles.headerRow}>
            <View style={[styles.headerIcon, haShadow(HA.brown)]}>
              <MetaphorIcon type={currentOng.metaphorType} size={56}/>
            </View>
            <View style={{ flex: 1 }}>
              <HAEyebrow>{currentOng.name}</HAEyebrow>
              <HATitle size={30} style={{ marginTop: 2 }}>{currentOng.shortName}</HATitle>
              {currentOng.description && (
                <Text style={styles.headerDesc} numberOfLines={2}>{currentOng.description}</Text>
              )}
            </View>
          </View>

          {/* Community-impact hero card with sparkline */}
          <View style={[styles.heroCard, haShadow(HA.brown, 4, 5)]}>
            <HAEyebrow>Généré par la communauté</HAEyebrow>
            <Text style={styles.heroBig}>
              {community ? formatEuros(community.totalEuros) : '—'}
            </Text>
            <Text style={styles.heroSubtitle}>
              {community ? 'Estimation, tous joueurs confondus' : 'Total momentanément indisponible'}
            </Text>

            {months.length >= 2 && (
              <>
                <View style={{ marginTop: 10 }}>
                  <ImpactSparkline values={months.map(m => m.totalEuros)}/>
                </View>
                <View style={styles.heroAxis}>
                  <Text style={styles.heroAxisLabel}>{MONTHS[months[0].month - 1]} {months[0].year}</Text>
                  <Text style={styles.heroAxisLabel}>
                    {MONTHS[months[months.length - 1].month - 1]} {months[months.length - 1].year}
                  </Text>
                </View>
              </>
            )}
          </View>

          {/* Active causes list */}
          <View style={{ marginTop: 22 }}>
            <View style={styles.sectionHeader}>
              <HAEyebrow>Causes actives</HAEyebrow>
              <Text style={styles.sectionMeta}>{currentOng.activeCauses.length} en cours</Text>
            </View>

            <View style={{ marginTop: 10, gap: 10 }}>
              {currentOng.activeCauses.map(c => {
                const on = c.id === pref.cause!.id;
                return (
                  <View
                    key={c.id}
                    style={[
                      styles.causeRow,
                      {
                        backgroundColor: on ? HA.cream : HA.card,
                        borderColor: on ? HA.terra : HA.brown,
                      },
                      haShadow(on ? HA.terra : HA.brown),
                    ]}
                  >
                    <View style={styles.causeRowHeader}>
                      <Text style={styles.causeRowName}>{c.name}</Text>
                      {on && (
                        <Text style={styles.causeRowTag}>● TA CAUSE</Text>
                      )}
                    </View>
                    {c.description && (
                      <Text style={styles.causeRowDesc} numberOfLines={2}>{c.description}</Text>
                    )}
                  </View>
                );
              })}
            </View>
          </View>

          {/* Change cause CTA */}
          <View style={{ marginTop: 22 }}>
            <HAButton onPress={startEditing}>Changer de cause</HAButton>
          </View>
        </>
      ) : pref ? (
        // Empty state — no cause yet
        <View style={{ marginTop: 40 }}>
          <HAEyebrow>Ma cause</HAEyebrow>
          <HATitle size={28} style={{ marginTop: 4 }}>
            <Italic>Aucune</Italic> cause choisie.
          </HATitle>
          <Text style={styles.subtitle}>
            Tes défis ont besoin d'une destination concrète.
          </Text>

          <View style={{ marginTop: 20 }}>
            <HAButton onPress={startEditing}>Choisir une cause →</HAButton>
          </View>
        </View>
      ) : (
        // Chargement échoué : le bandeau d'erreur est au-dessus
        <HAButton onPress={onRefresh} loading={refreshing}>Réessayer</HAButton>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  subtitle: { fontSize: 13.5, color: HA.mu, marginTop: 6, lineHeight: 20, fontFamily: haFonts.body },

  headerRow: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  headerIcon: {
    width: 72, height: 72, backgroundColor: HA.cream,
    borderRadius: 16, borderWidth: 2.2, borderColor: HA.brown,
    alignItems: 'center', justifyContent: 'center',
  },
  headerDesc: {
    fontSize: 12, color: HA.mu, marginTop: 4, lineHeight: 17, fontFamily: haFonts.body,
  },

  heroCard: {
    marginTop: 22, padding: 16,
    backgroundColor: HA.cream,
    borderWidth: 2.4, borderColor: HA.brown, borderRadius: 18,
  },
  heroBig: {
    fontFamily: haFonts.serif, fontSize: 40, color: HA.saffron,
    lineHeight: 42, marginTop: 6, letterSpacing: -0.8,
  },
  heroSubtitle: { fontSize: 12, color: HA.mu, marginTop: 4, fontFamily: haFonts.body },
  heroAxis: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 },
  heroAxisLabel: { fontSize: 10, color: HA.mu, fontFamily: haFonts.body },

  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline',
  },
  sectionMeta: { fontSize: 11, color: HA.mu, fontFamily: haFonts.body },

  causeRow: {
    paddingVertical: 12, paddingHorizontal: 12,
    borderWidth: 1.8, borderRadius: 14,
  },
  causeRowHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline',
  },
  causeRowName: { fontFamily: haFonts.serif, fontSize: 16, fontWeight: '700', color: HA.brown, flex: 1 },
  causeRowTag: { fontSize: 9.5, letterSpacing: 1.2, color: HA.terra, fontWeight: '700', fontFamily: haFonts.body },
  causeRowDesc: { fontSize: 12, color: HA.mu, marginTop: 4, lineHeight: 18, fontFamily: haFonts.body },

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
});
