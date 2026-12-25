import { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, Pressable,
  ActivityIndicator, ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { quizApi } from '../../services/api';
import ChallengeCredit from '../../components/ChallengeCredit';
import { HA, haFonts, haShadow } from '../../theme/ha';
import { HAEyebrow, HATitle, HAButton, HAErrorBanner, useScreenPadding } from '../../components/ha';
import { SmileFace } from '../../components/ha/Metaphors';

// Quiz game — matches board 09 (question) and board 10 (Merci result).
// One question at a time, A/B/C/D answers in the design's colored boxes,
// saffron bottom strip reminding what finishing the quiz is for.

type Question = {
  id: number;
  text: string;
  themeName: string;
  difficulty: number;
  answers: string[];
};

type QuestionResult = {
  questionId: number;
  selectedAnswer: string;
  isCorrect: boolean;
  correctAnswer: string;
  explanation: string;
};

type Phase = 'loading' | 'question' | 'results' | 'error';

// Answer-card palette — pulled from screens-app.jsx (the design's 4 colored
// boxes for A/B/C/D). Wraps cleanly when there are more than 4 answers (rare).
const ANSWER_PALETTE = [
  { bg: HA.yellowBg, br: HA.saffron },
  { bg: HA.greenBg,  br: HA.green },
  { bg: HA.blueBg,   br: HA.blue },
  { bg: HA.redBg,    br: HA.red },
];

// Espace insécable avant ? ! : ; pour que le signe ne passe jamais seul à la ligne
const fr = (text: string) => text.replace(/ ([?!:;])/g, '\u00A0$1');

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export default function QuizGame() {
  const router = useRouter();
  const screenPadding = useScreenPadding();

  const [phase, setPhase] = useState<Phase>('loading');
  const [sessionId, setSessionId] = useState<number>(0);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [answers, setAnswers] = useState<{ questionId: number; selectedAnswerText: string }[]>([]);
  const [results, setResults] = useState<QuestionResult[]>([]);
  const [score, setScore] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    quizApi.startSession()
      .then((data: { sessionId: number; questions: Question[] }) => {
        setSessionId(data.sessionId);
        setQuestions(data.questions);
        setPhase('question');
      })
      .catch((e: any) => {
        setError(e?.message ?? 'Impossible de charger le quiz.');
        setPhase('error');
      });
  }, []);

  const currentQuestion = questions[currentIndex];
  const isLastQuestion = currentIndex === questions.length - 1;

  const handleNext = async () => {
    if (selected === null) return;

    // Remplace la réponse à cette question si elle existe déjà (nouvel essai après une erreur réseau)
    const newAnswers = [...answers.filter(a => a.questionId !== currentQuestion.id), {
      questionId: currentQuestion.id, selectedAnswerText: selected,
    }];
    setAnswers(newAnswers);

    if (!isLastQuestion) {
      setCurrentIndex(i => i + 1);
      setSelected(null);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const data = await quizApi.completeSession(sessionId, newAnswers);
      setScore(data.score);
      setResults(data.results);
      setPhase('results');
    } catch (e: any) {
      setError(e?.message ?? 'Impossible de terminer la session.');
    } finally {
      setSubmitting(false);
    }
  };

  // ── LOADING ────────────────────────────────────────────────────────────────
  if (phase === 'loading') {
    return (
      <View style={{ flex: 1, backgroundColor: HA.sand, alignItems: 'center', justifyContent: 'center', gap: 14 }}>
        <ActivityIndicator size="large" color={HA.terra}/>
        <Text style={{ color: HA.mu, fontSize: 14, fontFamily: haFonts.body }}>
          Préparation du quiz…
        </Text>
      </View>
    );
  }

  // ── ERROR ──────────────────────────────────────────────────────────────────
  if (phase === 'error') {
    return (
      <View style={{ flex: 1, backgroundColor: HA.sand, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 }}>
        <HAErrorBanner message={error ?? 'Impossible de charger le quiz.'}/>
        <HAButton onPress={() => router.back()}>Retour</HAButton>
      </View>
    );
  }

  // ── RESULTS — board 10 (Merci) ─────────────────────────────────────────────
  if (phase === 'results') {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: HA.sand }}
        contentContainerStyle={screenPadding}
      >
        {/* Soft saffron halo */}
        <View style={styles.resultHalo}/>

        <View style={{ alignItems: 'center', gap: 8 }}>
          <HAEyebrow>Quiz terminé</HAEyebrow>
          <SmileFace size={120}/>

          <Text style={styles.merci}>Merci.</Text>

          <Text style={styles.resultIntro}>
            {score} bonne{score > 1 ? 's' : ''} réponse{score > 1 ? 's' : ''} sur {questions.length} · {Math.round((score / Math.max(questions.length, 1)) * 100)} %
          </Text>
        </View>

        {/* Vidéo bonus + montant réellement enregistré par le serveur */}
        <View style={{ marginTop: 22 }}>
          <ChallengeCredit type="quiz"/>
        </View>

        {/* Detailed answers */}
        <View style={{ marginTop: 18 }}>
          <HAEyebrow>Tes réponses</HAEyebrow>
          <View style={{ marginTop: 10, gap: 10 }}>
            {results.map((r, i) => (
              <View
                key={r.questionId}
                style={[
                  styles.resultRow,
                  {
                    backgroundColor: r.isCorrect ? HA.greenBg : HA.redBg,
                    borderColor: r.isCorrect ? HA.green : HA.red,
                  },
                  haShadow(HA.brown),
                ]}
              >
                <Text style={styles.resultRowQ}>
                  {i + 1}. {fr(questions.find(q => q.id === r.questionId)?.text ?? '')}
                </Text>
                <Text style={[styles.resultRowAnswer, { color: r.isCorrect ? HA.green : HA.red }]}>
                  {r.isCorrect ? '✓' : '✗'} {r.selectedAnswer}
                </Text>
                {!r.isCorrect && (
                  <Text style={styles.resultRowCorrect}>
                    Bonne réponse : {r.correctAnswer}
                  </Text>
                )}
                {r.explanation && (
                  <Text style={styles.resultRowExplain}>{r.explanation}</Text>
                )}
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    );
  }

  // ── QUESTION — board 09 ────────────────────────────────────────────────────
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: HA.sand }}
      contentContainerStyle={[screenPadding, { flexGrow: 1 }]}
    >
      {/* Top: close + progress + question count */}
      <View style={styles.topRow}>
        <Pressable
          onPress={() => router.back()}
          style={[styles.closeBtn, haShadow(HA.brown, 2, 3)]}
          accessibilityRole="button" accessibilityLabel="Quitter le quiz" hitSlop={8}
        >
          <Text style={styles.closeText}>×</Text>
        </Pressable>
        <View style={styles.topProgressBar}>
          <View
            style={[
              styles.topProgressFill,
              { width: `${((currentIndex + 1) / questions.length) * 100}%` },
            ]}
          />
        </View>
        <View style={[styles.countChip, haShadow(HA.brown, 2, 3)]}>
          <Text style={styles.countChipText}>
            {currentIndex + 1} / {questions.length}
          </Text>
        </View>
      </View>

      <View style={{ marginTop: 18 }}>
        <HAEyebrow color={HA.terra}>{currentQuestion.themeName}</HAEyebrow>
        <HATitle size={26} style={{ marginTop: 8 }}>
          {fr(currentQuestion.text)}
        </HATitle>
      </View>

      {error && <View style={{ marginTop: 12 }}><HAErrorBanner message={error}/></View>}

      {/* Answers */}
      <View style={{ marginTop: 22, gap: 10 }}>
        {currentQuestion.answers.map((answer, i) => {
          const isSelected = selected === answer;
          const p = ANSWER_PALETTE[i % ANSWER_PALETTE.length];
          return (
            <Pressable
              key={answer}
              onPress={() => setSelected(answer)}
              disabled={submitting}
              accessibilityRole="radio"
              accessibilityState={{ checked: isSelected }}
              style={[
                styles.answerCard,
                {
                  backgroundColor: p.bg,
                  borderColor: isSelected ? HA.terra : p.br,
                  borderWidth: isSelected ? 2.4 : 2,
                  opacity: selected !== null && !isSelected ? 0.55 : 1,
                },
                haShadow(HA.brown),
              ]}
            >
              <View style={styles.answerLetter}>
                <Text style={styles.answerLetterText}>{LETTERS[i] ?? String(i + 1)}</Text>
              </View>
              <Text style={styles.answerText}>{answer}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={{ flex: 1, minHeight: 12 }}/>

      {/* Saffron bottom strip */}
      <View style={[styles.sponsoredStrip, haShadow(HA.brownSoft)]}>
        <View>
          <Text style={styles.sponsoredEyebrow}>✦ IMPACT</Text>
          <Text style={styles.sponsoredText}>Termine le quiz pour générer un don</Text>
        </View>
        <Text style={styles.sponsoredGlyph}>€</Text>
      </View>

      {/* Bottom action */}
      <View style={{ marginTop: 12 }}>
        <HAButton onPress={handleNext} disabled={!selected || submitting} loading={submitting}>
          {isLastQuestion ? 'Voir les résultats →' : 'Suivant →'}
        </HAButton>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  closeBtn: {
    width: 34, height: 34, borderRadius: 17,
    backgroundColor: HA.card, borderWidth: 1.6, borderColor: HA.brown,
    alignItems: 'center', justifyContent: 'center',
  },
  closeText: { fontSize: 18, color: HA.brown, lineHeight: 18 },

  topProgressBar: {
    flex: 1, height: 6, backgroundColor: HA.card,
    borderWidth: 1.4, borderColor: HA.brown, borderRadius: 4, overflow: 'hidden',
  },
  topProgressFill: { height: '100%', backgroundColor: HA.terra },

  countChip: {
    backgroundColor: HA.cream, borderWidth: 1.6, borderColor: HA.brown,
    borderRadius: 100, paddingVertical: 4, paddingHorizontal: 12,
  },
  countChipText: {
    fontFamily: haFonts.serif, fontSize: 14, color: HA.brown,
  },

  answerCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 14, paddingHorizontal: 14, borderRadius: 14,
  },
  answerLetter: {
    width: 32, height: 32, borderRadius: 8,
    backgroundColor: HA.cream, borderWidth: 1.5, borderColor: HA.brown,
    alignItems: 'center', justifyContent: 'center',
  },
  answerLetterText: {
    fontFamily: haFonts.serif, fontSize: 16, fontWeight: '700', color: HA.brown,
  },
  answerText: {
    fontSize: 14.5, fontWeight: '500', color: HA.brown,
    fontFamily: haFonts.body, flex: 1,
  },

  sponsoredStrip: {
    backgroundColor: HA.saffron,
    borderRadius: 14, borderWidth: 1.8, borderColor: HA.brownSoft,
    paddingVertical: 12, paddingHorizontal: 14, marginTop: 12,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  sponsoredEyebrow: {
    fontSize: 9.5, letterSpacing: 1.4, fontWeight: '700', color: HA.brown,
    opacity: 0.7, fontFamily: haFonts.body,
  },
  sponsoredText: {
    fontSize: 13.5, fontWeight: '600', color: HA.brown, marginTop: 2, fontFamily: haFonts.body,
  },
  sponsoredGlyph: {
    fontFamily: haFonts.serif, fontSize: 22, fontWeight: '700', color: HA.brown,
  },

  // Results screen
  resultHalo: {
    position: 'absolute', top: 80, left: '50%',
    width: 280, height: 280, borderRadius: 140,
    backgroundColor: 'rgba(232,160,32,0.18)',
    marginLeft: -140,
  },
  merci: {
    fontFamily: haFonts.serif, fontSize: 64, color: HA.terra,
    lineHeight: 64, letterSpacing: -1.28, marginTop: 4,
  },
  resultIntro: {
    fontSize: 14, color: HA.brown, textAlign: 'center', maxWidth: 280,
    lineHeight: 21, marginTop: 4, fontFamily: haFonts.body,
  },

  resultRow: {
    paddingVertical: 12, paddingHorizontal: 14,
    borderWidth: 1.8, borderRadius: 12,
  },
  resultRowQ: { fontSize: 13.5, fontWeight: '600', color: HA.brown, fontFamily: haFonts.body },
  resultRowAnswer: { fontSize: 13, marginTop: 4, fontWeight: '700', fontFamily: haFonts.body },
  resultRowCorrect: { fontSize: 12.5, color: HA.brown, fontWeight: '600', marginTop: 2, fontFamily: haFonts.body },
  resultRowExplain: {
    fontSize: 12, color: HA.brownSoft, fontStyle: 'italic', marginTop: 4,
    lineHeight: 17, fontFamily: haFonts.body,
  },
});
