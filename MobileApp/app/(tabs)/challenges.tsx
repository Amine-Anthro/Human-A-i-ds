import { useCallback, useState } from 'react';
import {
  View, Text, StyleSheet, Pressable,
  ActivityIndicator, RefreshControl, ScrollView,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { challengesApi } from '../../services/api';
import { HA, haFonts, haShadow } from '../../theme/ha';
import { HAEyebrow, HATitle, Italic, HAErrorBanner, useScreenPadding } from '../../components/ha';

// Challenges tab. Echoes the quiz board (09) visual language: brown 2px borders,
// offset shadows, terra accents. Each challenge is a colored card (yellow/green/
// blue) reusing the answer-card palette from the design.

type ChallengesData = {
  date: string;
  quiz: { completed: boolean };
  wordle: { wordLength: number; completed: boolean } | null;
  memory: { setId: number; setName: string; pairsCount: number; completed: boolean } | null;
};

// One palette swatch per game — pulled from the quiz answer-card palette in
// screens-app.jsx. Keeps the visual rhythm of "each item has its own color".
const PALETTE = {
  quiz:   { bg: HA.yellowBg, accent: HA.saffron, letter: 'A' },
  wordle: { bg: HA.greenBg,  accent: HA.green,   letter: 'B' },
  memory: { bg: HA.blueBg,   accent: HA.blue,    letter: 'C' },
} as const;

export default function ChallengesScreen() {
  const router = useRouter();
  const screenPadding = useScreenPadding();
  const [data, setData] = useState<ChallengesData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchChallenges = useCallback(async () => {
    setError(null);
    try {
      const result = await challengesApi.getToday();
      setData(result);
    } catch (err: any) {
      setError(err.message ?? 'Impossible de charger les défis.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // À chaque retour sur l'onglet : un défi terminé doit passer en "Fait"
  useFocusEffect(useCallback(() => { fetchChallenges(); }, [fetchChallenges]));

  const onRefresh = () => { setRefreshing(true); fetchChallenges(); };

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: HA.sand, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={HA.terra}/>
      </View>
    );
  }

  const completedCount = [
    data?.quiz.completed, data?.wordle?.completed, data?.memory?.completed,
  ].filter(Boolean).length;
  const total = [data?.quiz, data?.wordle, data?.memory].filter(Boolean).length;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: HA.sand }}
      contentContainerStyle={[screenPadding, { paddingBottom: 24 }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh}/>}
    >
      <HAEyebrow>Défis du jour</HAEyebrow>
      <HATitle size={30} style={{ marginTop: 4 }}>
        Aujourd'hui · <Italic>{completedCount} / {total || 3}</Italic>
      </HATitle>
      <Text style={styles.subtitle}>
        Chaque défi génère un don. Reviens demain pour de nouveaux défis.
      </Text>

      {error && <View style={{ marginTop: 16 }}><HAErrorBanner message={error}/></View>}

      <View style={{ marginTop: 22, gap: 12 }}>
        <ChallengeCard
          letter={PALETTE.quiz.letter}
          bg={PALETTE.quiz.bg}
          accent={PALETTE.quiz.accent}
          title="Quiz"
          description="10 questions maximum sur tes thèmes"
          completed={data?.quiz.completed ?? false}
          onPress={() => router.push('/games/quiz')}
        />

        {data?.wordle && (
          <ChallengeCard
            letter={PALETTE.wordle.letter}
            bg={PALETTE.wordle.bg}
            accent={PALETTE.wordle.accent}
            title="Wordle"
            description={`Devine le mot en ${data.wordle.wordLength} lettres — 6 tentatives`}
            completed={data.wordle.completed}
            onPress={() => router.push('/games/wordle')}
          />
        )}

        {data?.memory && (
          <ChallengeCard
            letter={PALETTE.memory.letter}
            bg={PALETTE.memory.bg}
            accent={PALETTE.memory.accent}
            title="Memory"
            description={`${data.memory.setName} — ${data.memory.pairsCount} paires`}
            completed={data.memory.completed}
            onPress={() => router.push('/games/memory')}
          />
        )}
      </View>

      {/* All done — saffron sponsored-style banner echoing the quiz screen */}
      {completedCount === total && total > 0 && (
        <View style={[styles.allDoneBanner, haShadow(HA.brownSoft)]}>
          <View>
            <Text style={styles.allDoneEyebrow}>✦ TOUS LES DÉFIS TERMINÉS</Text>
            <Text style={styles.allDoneText}>Reviens demain pour de nouveaux défis.</Text>
          </View>
          <Text style={styles.allDoneGlyph}>€</Text>
        </View>
      )}
    </ScrollView>
  );
}

function ChallengeCard({
  letter, bg, accent, title, description, completed, onPress,
}: {
  letter: string;
  bg: string;
  accent: string;
  title: string;
  description: string;
  completed: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={completed}
      accessibilityRole="button"
      style={[
        styles.card,
        {
          backgroundColor: completed ? HA.card : bg,
          borderColor: completed ? HA.brown : accent,
          opacity: completed ? 0.78 : 1,
        },
        haShadow(HA.brown),
      ]}
    >
      <View style={[
        styles.letterBox,
        { backgroundColor: HA.cream, borderColor: HA.brown },
      ]}>
        <Text style={styles.letter}>{letter}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.cardTitle}>{title}</Text>
        <Text style={styles.cardDesc}>{description}</Text>
      </View>
      <Text style={[styles.status, { color: completed ? HA.green : accent }]}>
        {completed ? '✓ Fait' : 'Jouer →'}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  subtitle: { fontSize: 13.5, color: HA.mu, marginTop: 6, lineHeight: 20, fontFamily: haFonts.body },

  card: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 14, paddingHorizontal: 14,
    borderWidth: 2, borderRadius: 14,
  },
  letterBox: {
    width: 36, height: 36, borderRadius: 9,
    borderWidth: 1.5,
    alignItems: 'center', justifyContent: 'center',
  },
  letter: {
    fontFamily: haFonts.serif, fontWeight: '700', fontSize: 17, color: HA.brown,
  },
  cardTitle: {
    fontSize: 16, fontWeight: '700', color: HA.brown, fontFamily: haFonts.body,
  },
  cardDesc: {
    fontSize: 12.5, color: HA.brownSoft, marginTop: 2, fontFamily: haFonts.body,
  },
  status: { fontSize: 13, fontWeight: '700', fontFamily: haFonts.body },

  allDoneBanner: {
    marginTop: 22,
    backgroundColor: HA.saffron,
    borderWidth: 1.8, borderColor: HA.brownSoft, borderRadius: 14,
    paddingVertical: 12, paddingHorizontal: 14,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  allDoneEyebrow: {
    fontSize: 9.5, letterSpacing: 1.4, fontWeight: '700',
    color: HA.brown, opacity: 0.7, fontFamily: haFonts.body,
  },
  allDoneText: {
    fontSize: 13.5, fontWeight: '600', color: HA.brown, marginTop: 2, fontFamily: haFonts.body,
  },
  allDoneGlyph: {
    fontFamily: haFonts.serif, fontSize: 26, fontWeight: '700', color: HA.brown,
  },
});
