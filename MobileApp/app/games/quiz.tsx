import { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, Pressable,
  ActivityIndicator, ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { quizApi, challengesApi } from '../../services/api';
import RewardedVideoPrompt from '../../components/RewardedVideoPrompt';
import { HA, haFonts, haShadow } from '../../theme/ha';
import { HAEyebrow, HATitle, Italic, HAButton, HAErrorBanner } from '../../components/ha';
import { SmileFace, MetaRice } from '../../components/ha/Metaphors';

// Quiz game — matches board 09 (question) and board 10 (Merci result).
// One question at a time, A/B/C/D answers in the design's colored boxes,
// saffron sponsored bottom strip showing the impact a click is generating.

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

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export default function QuizGame() {
  const router = useRouter();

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
  const [showAdPrompt, setShowAdPrompt] = useState(false);

  useEffect(() => {
    quizApi.startSession()
      .then((data: { sessionId: number; questions: Question[] }) => {
        setSessionId(data.sessionId);
        setQuestions(data.questions);
        setPhase('question');
      })
      .catch(() => setPhase('error'));
  }, []);

  const currentQuestion = questions[currentIndex];
  const isLastQuestion = currentIndex === questions.length - 1;

  const handleSelect = (answer: string) => {
    if (selected !== null) return;
    setSelected(answer);
  };

  const handleNext = async () => {
    if (selected === null) return;

    const newAnswers = [...answers, { questionId: currentQuestion.id, selectedAnswerText: selected }];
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

  const handleFinish = () => setShowAdPrompt(true);

  const handleAdChoice = async (adType: 'banner' | 'rewarded_video') => {
    setShowAdPrompt(false);
    try {
      await challengesApi.complete('quiz', adType);
    } catch {
      // Non-bloquant
    }
    router.back();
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
        <HAErrorBanner message="Impossible de charger le quiz."/>
        <HAButton onPress={() => router.back()}>Retour</HAButton>
      </View>
    );
  }

  // ── RESULTS — board 10 (Merci) ─────────────────────────────────────────────
  if (phase === 'results') {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: HA.sand }}
        contentContainerStyle={{ paddingTop: 56, paddingHorizontal: 22, paddingBottom: 28 }}
      >
        {/* Soft saffron halo */}
        <View style={styles.resultHalo}/>

        <View style={{ alignItems: 'center', gap: 8 }}>
          <HAEyebrow>Quiz terminé</HAEyebrow>
          <SmileFace size={120}/>

          <Text style={styles.merci}>Merci.</Text>

          <Text style={styles.resultIntro}>
            {score} bonne{score > 1 ? 's' : ''} réponse{score > 1 ? 's' : ''} sur {questions.length} — ton quiz vient de générer :
          </Text>
        </View>

        {/* Impact summary */}
        <View style={[styles.impactCard, haShadow(HA.brown, 4, 5)]}>
          <View style={styles.impactRow}>
            <View style={styles.impactIconBox}>
              <MetaRice size={44}/>
            </View>
            <View style={{ flex: 1 }}>
              <HAEyebrow>Ton don du jour</HAEyebrow>
              <HATitle size={26} style={{ marginTop: 4 }}>
                <Italic>{score * 16} g</Italic> de riz
              </HATitle>
              <Text style={styles.impactSubtle}>
                ≈ une ration pour un enfant aujourd'hui
              </Text>
            </View>
          </View>

          <View style={styles.divider}/>

          <View style={styles.impactStats}>
            <Stat label="Revenu pub" value={`${(score * 0.003).toFixed(3)} €`}/>
            <Stat label="Bonnes réponses" value={`${score} / ${questions.length}`}/>
            <Stat label="Précision" value={`${Math.round((score / Math.max(questions.length, 1)) * 100)} %`}/>
          </View>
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
                  {i + 1}. {questions.find(q => q.id === r.questionId)?.text}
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

        <View style={{ marginTop: 22 }}>
          <HAButton onPress={handleFinish}>Voir mon impact</HAButton>
        </View>

        <RewardedVideoPrompt visible={showAdPrompt} onComplete={handleAdChoice}/>
      </ScrollView>
    );
  }

  // ── QUESTION — board 09 ────────────────────────────────────────────────────
  return (
    <View style={{ flex: 1, backgroundColor: HA.sand, paddingTop: 56, paddingHorizontal: 22, paddingBottom: 24 }}>
      {/* Top: close + progress + question count */}
      <View style={styles.topRow}>
        <Pressable
          onPress={() => router.back()}
          style={[styles.closeBtn, haShadow(HA.brown, 2, 3)]}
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
          {currentQuestion.text}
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
              onPress={() => handleSelect(answer)}
              disabled={selected !== null}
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

      <View style={{ flex: 1 }}/>

      {/* Sponsored saffron bottom strip */}
      <View style={[styles.sponsoredStrip, haShadow(HA.brownSoft)]}>
        <View>
          <Text style={styles.sponsoredEyebrow}>✦ PUB · IMPACT</Text>
          <Text style={styles.sponsoredText}>+0,003 € reversés à ton ONG</Text>
        </View>
        <Text style={styles.sponsoredGlyph}>€</Text>
      </View>

      {/* Bottom action */}
      <View style={{ marginTop: 12 }}>
        <HAButton onPress={handleNext} disabled={!selected || submitting} loading={submitting}>
          {isLastQuestion ? 'Voir les résultats →' : 'Suivant →'}
        </HAButton>
      </View>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text style={{
        fontFamily: haFonts.serif, fontSize: 18, color: HA.brown, fontWeight: '700',
      }}>{value}</Text>
      <Text style={{
        fontSize: 10, color: HA.mu, marginTop: 2,
        textTransform: 'uppercase', letterSpacing: 0.6, fontFamily: haFonts.body,
      }}>{label}</Text>
    </View>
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

  impactCard: {
    marginTop: 22, padding: 18,
    backgroundColor: HA.cream,
    borderWidth: 2.4, borderColor: HA.brown, borderRadius: 18,
  },
  impactRow: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  impactIconBox: {
    width: 56, height: 56, backgroundColor: HA.sand,
    borderRadius: 12, borderWidth: 1.8, borderColor: HA.brown,
    alignItems: 'center', justifyContent: 'center',
  },
  impactSubtle: {
    fontSize: 12, color: HA.mu, marginTop: 2, fontFamily: haFonts.body,
  },
  divider: { height: 1.5, backgroundColor: 'rgba(44,26,14,0.1)', marginVertical: 14 },
  impactStats: { flexDirection: 'row', justifyContent: 'space-between' },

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
