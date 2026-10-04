import { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ActivityIndicator, Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { challengesApi } from '../../services/api';
import RewardedVideoPrompt from '../../components/RewardedVideoPrompt';

// ── Types ─────────────────────────────────────────────────────────────────────

type Card = {
  index: number;
  label: string;
  emoji: string;
};

type CardState = 'hidden' | 'flipped' | 'matched';

type Phase = 'loading' | 'playing' | 'won' | 'error';

// ── Constantes ────────────────────────────────────────────────────────────────

const SCREEN_WIDTH = Dimensions.get('window').width;
const CARD_SIZE = (SCREEN_WIDTH - 40 - 18) / 4; // 4 colonnes, padding 20 de chaque côté, gap 6

// ── Composant principal ───────────────────────────────────────────────────────

export default function MemoryGame() {
  const router = useRouter();

  const [phase, setPhase] = useState<Phase>('loading');
  const [cards, setCards] = useState<Card[]>([]);
  const [states, setStates] = useState<CardState[]>([]);
  const [flipped, setFlipped] = useState<number[]>([]); // indices des cartes retournées (max 2)
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false); // empêche de cliquer pendant l'animation
  const [showAdPrompt, setShowAdPrompt] = useState(false);

  // Charge les cartes du Memory du jour
  useEffect(() => {
    challengesApi.getMemoryCards()
      .then((data: { id: number; name: string; cards: Card[] }) => {
        setCards(data.cards);
        setStates(Array(data.cards.length).fill('hidden'));
        setPhase('playing');
      })
      .catch(() => setPhase('error'));
  }, []);

  // Gère le clic sur une carte
  const handleCardPress = (index: number) => {
    if (locked) return;
    if (states[index] !== 'hidden') return;
    if (flipped.includes(index)) return;
    if (flipped.length === 2) return;

    const newFlipped = [...flipped, index];

    // Retourne la carte
    setStates(prev => {
      const next = [...prev];
      next[index] = 'flipped';
      return next;
    });
    setFlipped(newFlipped);

    // Si c'est la 2ème carte retournée → vérifie la paire
    if (newFlipped.length === 2) {
      setLocked(true);
      setMoves(m => m + 1);

      const [a, b] = newFlipped;
      const isMatch = cards[a].label === cards[b].label;

      setTimeout(() => {
        setStates(prev => {
          const next = [...prev];
          if (isMatch) {
            next[a] = 'matched';
            next[b] = 'matched';
          } else {
            next[a] = 'hidden';
            next[b] = 'hidden';
          }
          return next;
        });
        setFlipped([]);
        setLocked(false);
      }, 900);
    }
  };

  // Vérifie si toutes les paires sont trouvées
  useEffect(() => {
    if (phase !== 'playing' || cards.length === 0) return;
    const allMatched = states.length > 0 && states.every(s => s === 'matched');
    if (allMatched) {
      setPhase('won');
      // Le prompt "Double ta contribution" s'ouvre ; il appellera complete()
      setShowAdPrompt(true);
    }
  }, [states]);

  // Appelé par le modal : enregistre la contribution avec le bon adType
  const handleAdChoice = async (adType: 'banner' | 'rewarded_video') => {
    setShowAdPrompt(false);
    try {
      await challengesApi.complete('memory', adType);
    } catch {
      // Non-bloquant
    }
  };

  // ── Rendu ──────────────────────────────────────────────────────────────────

  if (phase === 'loading') {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#2e7d32" />
        <Text style={styles.loadingText}>Chargement du Memory…</Text>
      </View>
    );
  }

  if (phase === 'error') {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>Impossible de charger le Memory.</Text>
        <TouchableOpacity style={styles.btnPrimary} onPress={() => router.back()}>
          <Text style={styles.btnText}>Retour</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const matchedCount = states.filter(s => s === 'matched').length / 2;
  const pairsTotal = cards.length / 2;

  return (
    <View style={styles.container}>
      {/* Compteurs */}
      <View style={styles.statsRow}>
        <Text style={styles.stat}>{matchedCount}/{pairsTotal} paires</Text>
        <Text style={styles.stat}>{moves} coups</Text>
      </View>

      {/* Grille */}
      <View style={styles.grid}>
        {cards.map((card, index) => {
          const state = states[index];
          const isVisible = state === 'flipped' || state === 'matched';
          return (
            <TouchableOpacity
              key={index}
              style={[
                styles.card,
                isVisible && styles.cardFlipped,
                state === 'matched' && styles.cardMatched,
              ]}
              onPress={() => handleCardPress(index)}
              activeOpacity={0.7}
              disabled={state !== 'hidden' || locked}
            >
              {isVisible ? (
                <View style={styles.cardInner}>
                  <Text style={styles.cardEmoji}>{card.emoji}</Text>
                  <Text style={styles.cardLabel} numberOfLines={2}>{card.label}</Text>
                </View>
              ) : (
                <Text style={styles.cardBack}>?</Text>
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Victoire */}
      {phase === 'won' && (
        <View style={styles.wonBox}>
          <Text style={styles.wonTitle}>Toutes les paires trouvées !</Text>
          <Text style={styles.wonSub}>En {moves} coups</Text>
          <TouchableOpacity style={[styles.btnPrimary, { marginTop: 12 }]} onPress={() => router.back()}>
            <Text style={styles.btnText}>Retour aux défis</Text>
          </TouchableOpacity>
        </View>
      )}

      <RewardedVideoPrompt visible={showAdPrompt} onComplete={handleAdChoice} />
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16, padding: 24 },
  container: { flex: 1, padding: 20, gap: 16 },

  loadingText: { color: '#666', fontSize: 15 },
  errorText: { fontSize: 16, color: '#c62828' },

  statsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  stat: { fontSize: 15, color: '#555', fontWeight: '600' },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  card: {
    width: CARD_SIZE,
    height: CARD_SIZE,
    borderRadius: 10,
    backgroundColor: '#2e7d32',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardFlipped: {
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: '#2e7d32',
  },
  cardMatched: {
    backgroundColor: '#e8f5e9',
    borderColor: '#66bb6a',
  },
  cardBack: { fontSize: 24, color: '#fff', fontWeight: '800' },
  cardInner: { alignItems: 'center', gap: 2, padding: 4 },
  cardEmoji: { fontSize: 26 },
  cardLabel: { fontSize: 10, color: '#333', textAlign: 'center', fontWeight: '600' },

  wonBox: {
    backgroundColor: '#e8f5e9',
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
    gap: 4,
  },
  wonTitle: { fontSize: 20, fontWeight: '800', color: '#2e7d32' },
  wonSub: { fontSize: 14, color: '#555' },

  btnPrimary: {
    backgroundColor: '#2e7d32',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    width: '100%',
  },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
