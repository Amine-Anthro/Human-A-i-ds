import { useCallback, useState } from 'react';
import {
  View, Text, StyleSheet, Pressable,
  ActivityIndicator, RefreshControl, ScrollView,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { streakApi, impactApi, challengesApi, ongApi, preferencesApi } from '../../services/api';
import { HA, haFonts, haShadow } from '../../theme/ha';
import { HALogo, HAEyebrow, HAErrorBanner } from '../../components/ha';
import { MetaphorIcon } from '../../components/ha/Metaphors';

// Home tab — board 08 ("Accueil tabs"). Three vertical sections:
//   1. Header with greeting + streak chip
//   2. Hero "today's community impact" saffron number + featured daily quiz card
//   3. "My ONG" progress card + bottom CTA to today's challenges

type StreakData = {
  currentStreak: number;
  longestStreak: number;
  lastCheckIn: string | null;
  checkedInToday: boolean;
};

type ImpactData = {
  totalMetaphorUnits: number;
  todayMetaphorUnits: number;
  metaphorType: string;
  metaphorLabel: string;
  totalEuros: number;
  todayEuros: number;
  causeName: string | null;
  ongName: string | null;
  totalQuizCompleted: number;
  totalWordleCompleted: number;
  totalMemoryCompleted: number;
};

type ChallengesData = {
  date: string;
  quiz: { completed: boolean };
  wordle: { completed: boolean } | null;
  memory: { completed: boolean } | null;
};

type CurrentPref = {
  themeIds: number[];
  cause: { id: number; name: string; ongId: number; ongName: string } | null;
};

type Ong = {
  id: number; shortName: string; name: string;
  metaphorType: string; metaphorLabelPlural: string;
};

// "1 240 g" style number formatting — French-style thin spaces every 3 digits.
function formatNumber(n: number): string {
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export default function HomeScreen() {
  const router = useRouter();

  const [streak, setStreak] = useState<StreakData | null>(null);
  const [impact, setImpact] = useState<ImpactData | null>(null);
  const [challenges, setChallenges] = useState<ChallengesData | null>(null);
  const [pref, setPref] = useState<CurrentPref | null>(null);
  const [ong, setOng] = useState<Ong | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [checkingIn, setCheckingIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    const [s, i, c, p, o] = await Promise.allSettled([
      streakApi.get(),
      impactApi.get(),
      challengesApi.getToday(),
      preferencesApi.get(),
      ongApi.getAll(),
    ]);
    if (s.status === 'fulfilled') setStreak(s.value);
    if (i.status === 'fulfilled') setImpact(i.value);
    if (c.status === 'fulfilled') setChallenges(c.value);
    if (p.status === 'fulfilled') setPref(p.value);
    if (o.status === 'fulfilled' && p.status === 'fulfilled' && p.value.cause) {
      setOng(o.value.find((x: Ong) => x.id === p.value.cause!.ongId) ?? null);
    }

    if (s.status === 'rejected' && i.status === 'rejected' && c.status === 'rejected') {
      setError('Impossible de charger le tableau de bord.');
    }
    setLoading(false);
    setRefreshing(false);
  }, []);

  useFocusEffect(useCallback(() => { fetchAll(); }, [fetchAll]));

  const onRefresh = () => { setRefreshing(true); fetchAll(); };

  const handleCheckIn = async () => {
    setCheckingIn(true);
    try {
      const updated = await streakApi.checkIn();
      setStreak({
        currentStreak: updated.currentStreak,
        longestStreak: updated.longestStreak,
        lastCheckIn: new Date().toISOString().slice(0, 10),
        checkedInToday: true,
      });
    } catch {
      setError('Le check-in a échoué. Réessaie.');
    } finally {
      setCheckingIn(false);
    }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: HA.sand, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={HA.terra}/>
      </View>
    );
  }

  const completedCount = [
    challenges?.quiz.completed,
    challenges?.wordle?.completed,
    challenges?.memory?.completed,
  ].filter(Boolean).length;
  const challengesTotal = [challenges?.quiz, challenges?.wordle, challenges?.memory].filter(Boolean).length;

  // Saffron mega-number, formatted in French style. We show today's community-
  // wide euros if available; otherwise we surface the user's cumulative impact
  // as a sensible substitute so the hero is never empty.
  const heroEuros = impact?.todayEuros ?? impact?.totalEuros ?? 0;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: HA.sand }}
      contentContainerStyle={{ paddingTop: 56, paddingHorizontal: 22, paddingBottom: 24 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh}/>}
    >
      {/* Header */}
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.greeting}>Bonjour,</Text>
          <HALogo size={20}/>
        </View>
        <View style={[styles.streakChip, haShadow(HA.brown, 2, 3)]}>
          <View style={styles.streakDot}/>
          <Text style={styles.streakChipText}>🔥 {streak?.currentStreak ?? 0} jour{(streak?.currentStreak ?? 0) > 1 ? 's' : ''}</Text>
        </View>
      </View>

      {error && <View style={{ marginTop: 16 }}><HAErrorBanner message={error}/></View>}

      {/* Hero — Aujourd'hui · impact */}
      <View style={{ marginTop: 24 }}>
        <HAEyebrow>{impact?.causeName ? "Aujourd'hui · ton impact" : "Aujourd'hui"}</HAEyebrow>
        <Text style={styles.bigEuros}>{heroEuros.toFixed(4)} €</Text>
        <Text style={styles.bigEurosSubtitle}>
          {impact?.causeName
            ? `${formatNumber(impact?.totalMetaphorUnits ?? 0)} ${impact?.metaphorLabel} cumulés`
            : 'Choisis une cause pour voir ton impact'}
        </Text>
      </View>

      {/* Featured daily challenges card */}
      <Pressable
        onPress={() => router.push('/challenges')}
        style={[styles.heroCard, haShadow(HA.brown, 4, 5)]}
      >
        <View style={styles.heroCardGlow}/>
        <View style={styles.heroCardRow}>
          <HAEyebrow color={HA.terra}>Quiz du jour</HAEyebrow>
          <Text style={styles.heroCardCount}>
            {completedCount} / {challengesTotal || 3} complété{completedCount > 1 ? 's' : ''}
          </Text>
        </View>
        <Text style={styles.heroCardQuestion}>
          {completedCount === 0 && 'Réponds aux questions, génère un don, change une vie.'}
          {completedCount > 0 && completedCount < (challengesTotal || 3) && 'Continue ta lancée — il reste des défis aujourd\'hui.'}
          {completedCount > 0 && completedCount === (challengesTotal || 3) && 'Tous les défis du jour sont bouclés. Bravo !'}
        </Text>
        <View style={styles.heroCardFooter}>
          <Text style={styles.heroCardFooterText}>≈ 3 min · 5 questions</Text>
          <View style={styles.heroCardCta}>
            <Text style={styles.heroCardCtaText}>
              {completedCount === (challengesTotal || 3) ? 'Revoir' : 'Jouer'} →
            </Text>
          </View>
        </View>
      </Pressable>

      {/* My ONG progress */}
      {pref?.cause && (
        <View style={{ marginTop: 22 }}>
          <View style={styles.sectionHeader}>
            <HAEyebrow>Mon ONG</HAEyebrow>
            <Pressable onPress={() => router.push('/ong')}>
              <Text style={styles.sectionAction}>Changer</Text>
            </Pressable>
          </View>
          <View style={[styles.ongCard, haShadow(HA.brown)]}>
            <View style={styles.ongIconBox}>
              <MetaphorIcon type={ong?.metaphorType ?? impact?.metaphorType ?? null} size={40}/>
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <View style={styles.ongRow}>
                <Text style={styles.ongShort}>{ong?.shortName ?? pref.cause.ongName}</Text>
                <Text style={styles.ongImpactNumber}>
                  {formatNumber(impact?.totalMetaphorUnits ?? 0)} {impact?.metaphorLabel ?? ong?.metaphorLabelPlural ?? ''}
                </Text>
              </View>
              <Text style={styles.ongCauseName}>{pref.cause.name} · ton impact</Text>

              <View style={styles.progressBar}>
                <View style={[styles.progressFill, { width: '64%' }]}/>
              </View>
              <View style={styles.progressLabelRow}>
                <Text style={styles.progressLabel}>
                  Reversé : {(impact?.totalEuros ?? 0).toFixed(4)} €
                </Text>
                {!streak?.checkedInToday && (
                  <Pressable onPress={handleCheckIn} disabled={checkingIn}>
                    <Text style={[styles.checkInLink, checkingIn && { opacity: 0.5 }]}>
                      {checkingIn ? '...' : 'Check-in'}
                    </Text>
                  </Pressable>
                )}
              </View>
            </View>
          </View>
        </View>
      )}

      {/* Empty state for no cause yet */}
      {!pref?.cause && (
        <View style={[styles.emptyCard, haShadow(HA.brown)]}>
          <Text style={styles.emptyTitle}>Choisis une cause</Text>
          <Text style={styles.emptyText}>
            Tes défis quotidiens ont besoin d'une destination concrète.
          </Text>
          <Pressable
            onPress={() => router.push('/ong')}
            style={styles.emptyCta}
          >
            <Text style={styles.emptyCtaText}>Choisir une cause →</Text>
          </Pressable>
        </View>
      )}

      {/* Streak record block */}
      <View style={{ marginTop: 22 }}>
        <HAEyebrow>Série</HAEyebrow>
        <View style={[styles.streakBlock, haShadow(HA.brown)]}>
          <View style={styles.streakStat}>
            <Text style={styles.streakValue}>{streak?.currentStreak ?? 0}</Text>
            <Text style={styles.streakLabel}>en cours</Text>
          </View>
          <View style={styles.streakDivider}/>
          <View style={styles.streakStat}>
            <Text style={styles.streakValue}>{streak?.longestStreak ?? 0}</Text>
            <Text style={styles.streakLabel}>record</Text>
          </View>
          <View style={styles.streakDivider}/>
          <View style={styles.streakStat}>
            <Text style={styles.streakValueSmall}>
              {streak?.checkedInToday ? '✓' : '—'}
            </Text>
            <Text style={styles.streakLabel}>
              {streak?.checkedInToday ? 'check-in fait' : 'pas encore'}
            </Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  greeting: { fontSize: 13, color: HA.mu, fontFamily: haFonts.body },

  streakChip: {
    backgroundColor: HA.cream, borderWidth: 1.6, borderColor: HA.brown,
    borderRadius: 100, paddingVertical: 6, paddingHorizontal: 11,
    flexDirection: 'row', alignItems: 'center', gap: 6,
  },
  streakDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: HA.saffron },
  streakChipText: { fontSize: 12, fontWeight: '600', color: HA.brown, fontFamily: haFonts.body },

  bigEuros: {
    fontFamily: haFonts.serif, fontSize: 46, color: HA.saffron,
    lineHeight: 46, marginTop: 6, letterSpacing: -0.92,
  },
  bigEurosSubtitle: {
    fontSize: 12, color: HA.mu, marginTop: 4, fontFamily: haFonts.body,
  },

  heroCard: {
    marginTop: 22, backgroundColor: HA.cream,
    borderWidth: 2.4, borderColor: HA.brown, borderRadius: 18,
    padding: 18, overflow: 'hidden', position: 'relative',
  },
  heroCardGlow: {
    position: 'absolute', top: -40, right: -40, width: 140, height: 140,
    borderRadius: 70, backgroundColor: 'rgba(232,160,32,0.22)',
  },
  heroCardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heroCardCount: { fontSize: 11, color: HA.mu, fontFamily: haFonts.body },
  heroCardQuestion: {
    fontFamily: haFonts.serif, fontSize: 22, lineHeight: 26,
    color: HA.brown, marginTop: 10, letterSpacing: -0.2,
  },
  heroCardFooter: { marginTop: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heroCardFooterText: { fontSize: 12, color: HA.brownSoft, fontFamily: haFonts.body },
  heroCardCta: {
    backgroundColor: HA.terra, borderRadius: 100,
    paddingVertical: 8, paddingHorizontal: 16,
    ...haShadow('rgba(196,98,45,0.4)', 2, 3),
  },
  heroCardCtaText: { color: HA.cream, fontSize: 13, fontWeight: '600', fontFamily: haFonts.body },

  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'baseline', marginBottom: 8,
  },
  sectionAction: { fontSize: 12, color: HA.terra, fontWeight: '600', fontFamily: haFonts.body },

  ongCard: {
    backgroundColor: HA.card, borderWidth: 2, borderColor: HA.brown,
    borderRadius: 14, padding: 14,
    flexDirection: 'row', gap: 12, alignItems: 'center',
  },
  ongIconBox: {
    width: 52, height: 52, backgroundColor: HA.sand,
    borderRadius: 10, borderWidth: 1.5, borderColor: HA.brown,
    alignItems: 'center', justifyContent: 'center',
  },
  ongRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 },
  ongShort: { fontFamily: haFonts.serif, fontWeight: '700', fontSize: 16, color: HA.brown },
  ongImpactNumber: { fontSize: 12, color: HA.saffron, fontWeight: '600', fontFamily: haFonts.body },
  ongCauseName: { fontSize: 11, color: HA.mu, marginTop: 1, fontFamily: haFonts.body },

  progressBar: {
    marginTop: 8, height: 6, backgroundColor: HA.sand,
    borderRadius: 3, borderWidth: 1, borderColor: 'rgba(44,26,14,0.15)',
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: HA.saffron, borderRadius: 3 },
  progressLabelRow: {
    flexDirection: 'row', justifyContent: 'space-between', marginTop: 4,
  },
  progressLabel: { fontSize: 10, color: HA.mu, fontFamily: haFonts.body },
  checkInLink: { fontSize: 10, color: HA.terra, fontWeight: '700', fontFamily: haFonts.body },

  emptyCard: {
    marginTop: 22, padding: 18,
    backgroundColor: HA.card, borderWidth: 2, borderColor: HA.brown,
    borderRadius: 14,
  },
  emptyTitle: { fontFamily: haFonts.serif, fontWeight: '700', fontSize: 18, color: HA.brown },
  emptyText: { fontSize: 13, color: HA.mu, marginTop: 6, lineHeight: 19, fontFamily: haFonts.body },
  emptyCta: {
    marginTop: 12, alignSelf: 'flex-start',
    backgroundColor: HA.terra, borderRadius: 100,
    paddingVertical: 9, paddingHorizontal: 16,
  },
  emptyCtaText: { color: HA.cream, fontSize: 13, fontWeight: '600', fontFamily: haFonts.body },

  streakBlock: {
    marginTop: 8, padding: 16, backgroundColor: HA.card,
    borderWidth: 2, borderColor: HA.brown, borderRadius: 14,
    flexDirection: 'row',
  },
  streakStat: { flex: 1, alignItems: 'center' },
  streakDivider: { width: 1, backgroundColor: 'rgba(44,26,14,0.12)' },
  streakValue: {
    fontFamily: haFonts.serif, fontSize: 26, color: HA.terra,
    fontWeight: '700', lineHeight: 28,
  },
  streakValueSmall: {
    fontFamily: haFonts.serif, fontSize: 20, color: HA.terra,
    fontWeight: '700', lineHeight: 24,
  },
  streakLabel: {
    fontSize: 10, color: HA.mu, marginTop: 2,
    textTransform: 'uppercase', letterSpacing: 0.5, fontFamily: haFonts.body,
  },
});
