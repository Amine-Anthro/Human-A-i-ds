import { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ActivityIndicator, ScrollView, TextInput, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { challengesApi } from '../../services/api';
import RewardedVideoPrompt from '../../components/RewardedVideoPrompt';

// ── Constantes ────────────────────────────────────────────────────────────────

const MAX_ATTEMPTS = 6;

// ── Types ─────────────────────────────────────────────────────────────────────

type LetterState = 'correct' | 'present' | 'absent' | 'empty' | 'pending';

type Row = { letter: string; state: LetterState }[];

type Phase = 'loading' | 'playing' | 'won' | 'lost' | 'error';

// ── Composant principal ───────────────────────────────────────────────────────

export default function WordleGame() {
  const router = useRouter();

  const [phase, setPhase] = useState<Phase>('loading');
  const [wordLength, setWordLength] = useState(5);
  const [hint, setHint] = useState<string | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [currentGuess, setCurrentGuess] = useState('');
  const [currentAttempt, setCurrentAttempt] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [solution, setSolution] = useState<string | null>(null);
  const [showAdPrompt, setShowAdPrompt] = useState(false);
  const inputRef = useRef<TextInput>(null);

  // Charge les infos du mot du jour
  useEffect(() => {
    challengesApi.getWordleInfo()
      .then((data: { wordLength: number; hint?: string }) => {
        setWordLength(data.wordLength);
        setHint(data.hint ?? null);
        // Initialise la grille : MAX_ATTEMPTS lignes de wordLength cases vides
        setRows(
          Array.from({ length: MAX_ATTEMPTS }, () =>
            Array.from({ length: data.wordLength }, () => ({ letter: '', state: 'empty' as LetterState }))
          )
        );
        setPhase('playing');
        setTimeout(() => inputRef.current?.focus(), 100);
      })
      .catch(() => setPhase('error'));
  }, []);

  // Soumet la tentative courante
  const handleSubmit = async () => {
    const guess = currentGuess.trim().toUpperCase();

    if (guess.length !== wordLength) {
      Alert.alert('Mot incomplet', `Le mot doit faire ${wordLength} lettres.`);
      return;
    }

    setSubmitting(true);
    try {
      const data: { guess: string; feedback: string[]; isCorrect: boolean; solution: string | null } =
        await challengesApi.guessWordle(guess);

      // Met à jour la ligne avec le feedback
      const updatedRows = rows.map((row, i) => {
        if (i !== currentAttempt) return row;
        return guess.split('').map((letter, j) => ({
          letter,
          state: data.feedback[j] as LetterState,
        }));
      });

      setRows(updatedRows);
      setCurrentGuess('');

      if (data.isCorrect) {
        setSolution(data.solution);
        setPhase('won');
        // Le prompt "Double ta contribution" s'ouvre ; il appellera complete()
        // avec le bon adType selon le choix de l'utilisateur.
        setShowAdPrompt(true);
        return;
      }

      const nextAttempt = currentAttempt + 1;
      if (nextAttempt >= MAX_ATTEMPTS) {
        // Défaite : on récupère le mot, puis le prompt "Double ta contribution"
        // s'ouvre. L'utilisateur est crédité même en cas de défaite (il a vu les pubs).
        setPhase('lost');
        try {
          const sol = await challengesApi.getWordleSolution();
          setSolution(sol.solution);
        } catch {
          // Solution indisponible : on laisse null, l'UI gère
        }
        setShowAdPrompt(true);
        return;
      }

      setCurrentAttempt(nextAttempt);
      setTimeout(() => inputRef.current?.focus(), 100);
    } catch (err: any) {
      Alert.alert('Erreur', err.message ?? 'Une erreur est survenue.');
    } finally {
      setSubmitting(false);
    }
  };

  // Appelé par le modal : enregistre la contribution avec le bon adType
  const handleAdChoice = async (adType: 'banner' | 'rewarded_video') => {
    setShowAdPrompt(false);
    try {
      await challengesApi.complete('wordle', adType);
    } catch {
      // Non-bloquant
    }
  };

  // ── Rendu ──────────────────────────────────────────────────────────────────

  if (phase === 'loading') {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#2e7d32" />
        <Text style={styles.loadingText}>Chargement du Wordle…</Text>
      </View>
    );
  }

  if (phase === 'error') {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>Impossible de charger le Wordle.</Text>
        <TouchableOpacity style={styles.btnPrimary} onPress={() => router.back()}>
          <Text style={styles.btnText}>Retour</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isGameOver = phase === 'won' || phase === 'lost';

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      {hint && <Text style={styles.hint}>Indice : {hint}</Text>}

      {/* Grille */}
      <View style={styles.grid}>
        {rows.map((row, rowIndex) => (
          <View key={rowIndex} style={styles.row}>
            {row.map((cell, colIndex) => {
              // La ligne en cours affiche les lettres tapées
              const letter =
                rowIndex === currentAttempt && !isGameOver
                  ? currentGuess[colIndex] ?? ''
                  : cell.letter;
              const state: LetterState =
                rowIndex === currentAttempt && !isGameOver ? 'pending' : cell.state;

              return (
                <View key={colIndex} style={[styles.cell, cellStyle(state)]}>
                  <Text style={[styles.cellText, state !== 'pending' && state !== 'empty' && styles.cellTextLight]}>
                    {letter.toUpperCase()}
                  </Text>
                </View>
              );
            })}
          </View>
        ))}
      </View>

      {/* Résultat */}
      {phase === 'won' && (
        <View style={styles.resultBox}>
          <Text style={styles.resultTitle}>Bravo !</Text>
          <Text style={styles.resultSub}>
            Trouvé en {currentAttempt + 1} tentative{currentAttempt > 0 ? 's' : ''} !
          </Text>
        </View>
      )}
      {phase === 'lost' && (
        <View style={[styles.resultBox, styles.resultBoxLost]}>
          <Text style={styles.resultTitle}>Perdu !</Text>
          {solution && <Text style={styles.resultSub}>Le mot était : <Text style={{ fontWeight: '800' }}>{solution}</Text></Text>}
        </View>
      )}

      {/* Input caché + clavier natif */}
      {!isGameOver && (
        <View style={styles.inputRow}>
          <TextInput
            ref={inputRef}
            style={styles.hiddenInput}
            value={currentGuess}
            onChangeText={t => setCurrentGuess(t.toUpperCase().replace(/[^A-ZÀÂÄÉÈÊËÎÏÔÙÛÜÇ]/gi, '').slice(0, wordLength))}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={wordLength}
            onSubmitEditing={handleSubmit}
            returnKeyType="done"
            editable={!submitting}
          />
          <TouchableOpacity
            style={[styles.btnPrimary, (currentGuess.length < wordLength || submitting) && styles.btnDisabled]}
            onPress={handleSubmit}
            disabled={currentGuess.length < wordLength || submitting}
          >
            {submitting
              ? <ActivityIndicator color="#fff" size="small" />
              : <Text style={styles.btnText}>Valider</Text>
            }
          </TouchableOpacity>
        </View>
      )}

      {isGameOver && (
        <TouchableOpacity style={styles.btnPrimary} onPress={() => router.back()}>
          <Text style={styles.btnText}>Retour aux défis</Text>
        </TouchableOpacity>
      )}

      <RewardedVideoPrompt visible={showAdPrompt} onComplete={handleAdChoice} />
    </ScrollView>
  );
}

// ── Helpers de style ──────────────────────────────────────────────────────────

function cellStyle(state: LetterState) {
  switch (state) {
    case 'correct': return { backgroundColor: '#388e3c', borderColor: '#388e3c' };
    case 'present': return { backgroundColor: '#f9a825', borderColor: '#f9a825' };
    case 'absent':  return { backgroundColor: '#757575', borderColor: '#757575' };
    case 'pending': return { backgroundColor: '#fff', borderColor: '#2e7d32' };
    default:        return { backgroundColor: '#fff', borderColor: '#ddd' };
  }
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16, padding: 24 },
  container: { flexGrow: 1, alignItems: 'center', padding: 20, gap: 20 },

  loadingText: { color: '#666', fontSize: 15 },
  errorText: { fontSize: 16, color: '#c62828' },
  hint: { fontSize: 14, color: '#555', fontStyle: 'italic', textAlign: 'center' },

  grid: { gap: 6 },
  row: { flexDirection: 'row', gap: 6 },
  cell: {
    width: 52,
    height: 52,
    borderWidth: 2,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cellText: { fontSize: 22, fontWeight: '800', color: '#222' },
  cellTextLight: { color: '#fff' },

  resultBox: {
    backgroundColor: '#e8f5e9',
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
    width: '100%',
    gap: 4,
  },
  resultBoxLost: { backgroundColor: '#fce4ec' },
  resultTitle: { fontSize: 22, fontWeight: '800', color: '#1a1a1a' },
  resultSub: { fontSize: 15, color: '#555' },

  inputRow: { flexDirection: 'row', gap: 10, alignItems: 'center', width: '100%' },
  hiddenInput: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: '#2e7d32',
    borderRadius: 10,
    padding: 12,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 6,
    color: '#1a1a1a',
    backgroundColor: '#fafafa',
    textAlign: 'center',
  },

  btnPrimary: {
    backgroundColor: '#2e7d32',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
    width: '100%',
  },
  btnDisabled: { backgroundColor: '#bbb' },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
