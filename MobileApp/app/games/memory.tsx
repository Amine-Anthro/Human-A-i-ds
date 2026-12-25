import { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, Pressable,
  ActivityIndicator, ScrollView, useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { challengesApi } from '../../services/api';
import ChallengeCredit from '../../components/ChallengeCredit';
import { HA, haFonts, haShadow } from '../../theme/ha';
import { HAButton, HAErrorBanner, HATitle, Italic } from '../../components/ha';

// ── Types ─────────────────────────────────────────────────────────────────────

type Card = {
  index: number;
  label: string;
  emoji: string;
};

type CardState = 'hidden' | 'flipped' | 'matched';

type Phase = 'loading' | 'playing' | 'won' | 'error';

// ── Constantes ────────────────────────────────────────────────────────────────

const COLUMNS = 4;
const GAP = 6;
const PADDING = 20;
const MAX_GRID_WIDTH = 440;

// ── Composant principal ───────────────────────────────────────────────────────

export default function MemoryGame() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const gridWidth = Math.min(width - PADDING * 2, MAX_GRID_WIDTH);
  // Arrondi vers le bas : un pixel de trop ferait passer la 4e carte à la ligne
  const cardSize = Math.floor((gridWidth - GAP * (COLUMNS - 1)) / COLUMNS);

  const [phase, setPhase] = useState<Phase>('loading');
  const [error, setError] = useState('');
  const [cards, setCards] = useState<Card[]>([]);
  const [states, setStates] = useState<CardState[]>([]);
  const [flipped, setFlipped] = useState<number[]>([]); // indices des cartes retournées (max 2)
  const [moves, setMoves] = useState(0);
  const flipTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Charge les cartes du Memory du jour
  useEffect(() => {
    challengesApi.getMemoryCards()
      .then((data: { id: number; name: string; cards: Card[] }) => {
        setCards(data.cards);
        setStates(Array(data.cards.length).fill('hidden'));
        setPhase('playing');
      })
      .catch((e: any) => {
        setError(e.message ?? 'Impossible de charger le Memory.');
        setPhase('error');
      });
    return () => { if (flipTimer.current) clearTimeout(flipTimer.current); };
  }, []);

  // Gère le clic sur une carte
  const handleCardPress = (index: number) => {
    if (states[index] !== 'hidden' || flipped.length === 2) return;

    const newFlipped = [...flipped, index];
    setStates(prev => prev.map((s, i) => (i === index ? 'flipped' : s)));
    setFlipped(newFlipped);

    // Si c'est la 2ème carte retournée → vérifie la paire
    if (newFlipped.length === 2) {
      setMoves(m => m + 1);

      const [a, b] = newFlipped;
      const result: CardState = cards[a].label === cards[b].label ? 'matched' : 'hidden';

      flipTimer.current = setTimeout(() => {
        setStates(prev => prev.map((s, i) => (i === a || i === b ? result : s)));
        setFlipped([]);
      }, 900);
    }
  };

  // Vérifie si toutes les paires sont trouvées
  useEffect(() => {
    if (phase === 'playing' && states.length > 0 && states.every(s => s === 'matched')) {
      setPhase('won');
    }
  }, [phase, states]);

  // ── Rendu ──────────────────────────────────────────────────────────────────

  if (phase === 'loading') {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={HA.terra}/>
        <Text style={styles.loadingText}>Chargement du Memory…</Text>
      </View>
    );
  }

  if (phase === 'error') {
    return (
      <View style={styles.centered}>
        <HAErrorBanner message={error}/>
        <HAButton onPress={() => router.back()}>Retour</HAButton>
      </View>
    );
  }

  const matchedCount = states.filter(s => s === 'matched').length / 2;
  const pairsTotal = cards.length / 2;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* Compteurs */}
      <View style={[styles.statsRow, { width: gridWidth }]}>
        <Text style={styles.stat}>{matchedCount} / {pairsTotal} paires</Text>
        <Text style={styles.stat}>{moves} coup{moves > 1 ? 's' : ''}</Text>
      </View>

      {/* Victoire — au-dessus de la grille, pour rester visible sur petit écran */}
      {phase === 'won' && (
        <View style={styles.wonBox}>
          <HATitle size={26}>Toutes les paires <Italic>trouvées</Italic> !</HATitle>
          <ChallengeCredit type="memory"/>
        </View>
      )}

      {/* Grille */}
      <View style={[styles.grid, { width: gridWidth }]}>
        {cards.map((card, index) => {
          const state = states[index];
          const isVisible = state !== 'hidden';
          return (
            <Pressable
              key={index}
              style={[
                styles.card,
                { width: cardSize, height: cardSize },
                isVisible && styles.cardFlipped,
                state === 'matched' && styles.cardMatched,
                !isVisible && haShadow(HA.brown, 2, 3),
              ]}
              onPress={() => handleCardPress(index)}
              disabled={isVisible || flipped.length === 2}
              accessibilityRole="button"
              accessibilityLabel={isVisible ? card.label : `Carte ${index + 1}, face cachée`}
            >
              {isVisible ? (
                <>
                  <Text style={styles.cardEmoji}>{card.emoji}</Text>
                  <Text style={styles.cardLabel} numberOfLines={1} adjustsFontSizeToFit>{card.label}</Text>
                </>
              ) : (
                <Text style={styles.cardBack}>?</Text>
              )}
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16, padding: 24 },
  container: { flexGrow: 1, alignItems: 'center', padding: PADDING, paddingBottom: 40, gap: 16 },

  loadingText: { color: HA.mu, fontSize: 14, fontFamily: haFonts.body },

  statsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  stat: { fontSize: 15, color: HA.brownSoft, fontWeight: '600', fontFamily: haFonts.body },

  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  card: {
    borderRadius: 10, borderWidth: 1.8, borderColor: HA.brown,
    backgroundColor: HA.terra,
    justifyContent: 'center', alignItems: 'center', padding: 3,
  },
  cardFlipped: { backgroundColor: HA.card },
  cardMatched: { backgroundColor: HA.greenBg, borderColor: HA.green },
  cardBack: { fontFamily: haFonts.serif, fontSize: 24, color: HA.cream, fontWeight: '700' },
  cardEmoji: { fontSize: 26 },
  cardLabel: { fontSize: 10, color: HA.brown, textAlign: 'center', fontWeight: '600', fontFamily: haFonts.body },

  wonBox: { width: '100%', maxWidth: MAX_GRID_WIDTH, alignItems: 'center', gap: 14 },
});
