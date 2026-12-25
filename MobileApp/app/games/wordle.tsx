import { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet,
  ActivityIndicator, ScrollView, TextInput, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { challengesApi } from '../../services/api';
import ChallengeCredit from '../../components/ChallengeCredit';
import { HA, haFonts } from '../../theme/ha';
import { HAButton, HAErrorBanner, HATitle, Italic } from '../../components/ha';

// ── Types ─────────────────────────────────────────────────────────────────────

type LetterState = 'correct' | 'present' | 'absent';

type Guess = { guess: string; feedback: LetterState[] };

// État de la partie du jour. Le serveur garde les tentatives : quitter l'écran puis
// revenir reprend la partie au lieu d'en recommencer une.
type Game = {
  date: string;
  wordLength: number;
  maxAttempts: number;
  hint: string | null;
  guesses: Guess[];
  isOver: boolean;
  isSolved: boolean;
  solution: string | null;
  completed: boolean; // don déjà enregistré
};

const STATE_LABEL: Record<LetterState, string> = {
  correct: 'bien placée', present: 'mal placée', absent: 'absente',
};

// Majuscules sans accents ("é" → "E"), comme les mots à trouver
const toLetters = (text: string) =>
  text.normalize('NFD').toUpperCase().replace(/[^A-Z]/g, '');

// ── Composant principal ───────────────────────────────────────────────────────

export default function WordleGame() {
  const router = useRouter();

  const [game, setGame] = useState<Game | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [currentGuess, setCurrentGuess] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<TextInput>(null);

  // Charge la partie du jour
  useEffect(() => {
    challengesApi.getWordleInfo()
      .then(setGame)
      .catch((e: any) => setLoadError(e.message ?? 'Impossible de charger le Wordle.'));
  }, []);

  // Soumet la tentative courante
  const handleSubmit = async () => {
    if (!game || submitting || currentGuess.length !== game.wordLength) return;

    setError(null);
    setSubmitting(true);
    try {
      const data: Guess & { isCorrect: boolean; isOver: boolean; solution: string | null } =
        await challengesApi.guessWordle(currentGuess, game.date);

      setGame({
        ...game,
        guesses: [...game.guesses, { guess: data.guess, feedback: data.feedback }],
        isOver: data.isOver,
        isSolved: data.isCorrect,
        solution: data.solution,
      });
      setCurrentGuess('');
      if (!data.isOver) setTimeout(() => inputRef.current?.focus(), 100);
    } catch (e: any) {
      setError(e.message ?? 'Une erreur est survenue.');
    } finally {
      setSubmitting(false);
    }
  };

  // ── Rendu ──────────────────────────────────────────────────────────────────

  if (loadError) {
    return (
      <View style={styles.centered}>
        <HAErrorBanner message={loadError}/>
        <HAButton onPress={() => router.back()}>Retour</HAButton>
      </View>
    );
  }

  if (!game) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={HA.terra}/>
        <Text style={styles.text}>Chargement du Wordle…</Text>
      </View>
    );
  }

  const attempts = game.guesses.length;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        {game.hint && <Text style={styles.hint}>Indice : {game.hint}</Text>}

        {/* Grille */}
        <View style={styles.grid}>
          {Array.from({ length: game.maxAttempts }, (_, rowIndex) => {
            const played = game.guesses[rowIndex];
            const isCurrent = rowIndex === attempts && !game.isOver;
            const letters = played?.guess ?? (isCurrent ? currentGuess : '');
            return (
              <View key={rowIndex} style={styles.row}>
                {Array.from({ length: game.wordLength }, (_, i) => {
                  const state = played?.feedback[i];
                  return (
                    <View
                      key={i}
                      style={[styles.cell, isCurrent && styles.cellCurrent, state && CELL_STYLES[state]]}
                      accessible={!!state}
                      accessibilityLabel={state && `${letters[i]}, ${STATE_LABEL[state]}`}
                    >
                      <Text style={[styles.cellText, state && { color: state === 'present' ? HA.brown : '#fff' }]}>
                        {letters[i] ?? ''}
                      </Text>
                    </View>
                  );
                })}
              </View>
            );
          })}
        </View>

        {error && <View style={{ width: '100%' }}><HAErrorBanner message={error}/></View>}

        {!game.isOver ? (
          <View style={styles.inputRow}>
            <TextInput
              ref={inputRef}
              style={styles.input}
              value={currentGuess}
              onChangeText={t => setCurrentGuess(toLetters(t).slice(0, game.wordLength))}
              autoFocus
              autoCapitalize="characters"
              autoCorrect={false}
              autoComplete="off"
              onSubmitEditing={handleSubmit}
              submitBehavior="submit"
              returnKeyType="done"
              editable={!submitting}
              accessibilityLabel={`Ta proposition, ${game.wordLength} lettres`}
            />
            <HAButton
              full={false}
              onPress={handleSubmit}
              loading={submitting}
              disabled={currentGuess.length < game.wordLength}
            >
              Valider
            </HAButton>
          </View>
        ) : (
          <View style={styles.result}>
            <HATitle size={30}>{game.isSolved ? 'Bravo !' : 'Perdu !'}</HATitle>
            <Text style={styles.text}>
              {game.isSolved
                ? `Trouvé en ${attempts} tentative${attempts > 1 ? 's' : ''}.`
                : <>Le mot était <Italic>{game.solution}</Italic>. Ta partie compte quand même !</>}
            </Text>
            {game.completed
              ? <HAButton onPress={() => router.navigate('/challenges')}>Retour aux défis</HAButton>
              : <ChallengeCredit type="wordle"/>}
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const CELL_STYLES = {
  correct: { backgroundColor: '#3F7D4E', borderColor: '#3F7D4E' },
  present: { backgroundColor: HA.saffron, borderColor: HA.saffron },
  absent:  { backgroundColor: HA.mu, borderColor: HA.mu },
};

const styles = StyleSheet.create({
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16, padding: 24 },
  container: { flexGrow: 1, alignItems: 'center', padding: 20, paddingBottom: 40, gap: 20 },

  text: { color: HA.brownSoft, fontSize: 15, textAlign: 'center', lineHeight: 22, fontFamily: haFonts.body },
  hint: { fontSize: 14, color: HA.brownSoft, fontStyle: 'italic', textAlign: 'center', fontFamily: haFonts.body },

  grid: { gap: 6 },
  row: { flexDirection: 'row', gap: 6 },
  cell: {
    width: 50, height: 50, borderWidth: 2, borderRadius: 8,
    borderColor: 'rgba(44,26,14,0.2)', backgroundColor: HA.card,
    justifyContent: 'center', alignItems: 'center',
  },
  cellCurrent: { borderColor: HA.terra },
  cellText: { fontSize: 22, fontWeight: '800', color: HA.brown, fontFamily: haFonts.body },

  result: { width: '100%', alignItems: 'center', gap: 12 },

  inputRow: { flexDirection: 'row', gap: 10, alignItems: 'center', width: '100%', maxWidth: 440 },
  input: {
    flex: 1, minWidth: 0, borderWidth: 1.8, borderColor: HA.brown, borderRadius: 12, padding: 12,
    fontSize: 18, fontWeight: '700', letterSpacing: 6, textAlign: 'center',
    color: HA.brown, backgroundColor: HA.card, fontFamily: haFonts.body,
  },
});
