import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useProgress } from '../../src/data/progress';
import {
  gradeQuestions,
  theoryModuleById,
  theoryModules,
  theoryQuiz,
} from '../../src/domain/theory';
import type { QuizQuestion } from '../../src/domain/theory';
import { useI18n } from '../../src/ui/i18n';
import {
  Button,
  Card,
  Chip,
  ErrorText,
  Glyph,
  Heading,
  ProgressBar,
  Screen,
  Txt,
  styles,
  useColors,
} from '../../src/ui/kit';

type ReviewFilter = 'all' | 'wrong' | 'right';
const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export default function QuizScreen() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const rawId = Array.isArray(params.id) ? params.id[0] : params.id;
  const quizId = rawId ?? '';

  const c = useColors();
  const router = useRouter();
  const { state, saveQuizScore } = useProgress();
  const { t } = useI18n();

  const isFinal = quizId === 'final';
  const mod = !isFinal ? theoryModuleById(quizId) : undefined;
  const questions: readonly QuizQuestion[] = isFinal ? theoryQuiz : mod?.quiz ?? [];

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('all');

  useEffect(() => {
    setCurrentIndex(0);
    setAnswers({});
    setSubmitted(false);
    setReviewFilter('all');
  }, [quizId]);

  if (!isFinal && !mod) {
    return (
      <Screen
        back
        fallback="/theory"
        title={t('quiz.notFoundTitle')}
        detail={t('quiz.notFoundDetail')}
      >
        <Card style={styles.group}>
          <Txt>{t('quiz.notFoundDetail')}</Txt>
          <Button
            label={t('quiz.backToTheory')}
            icon="arrow-left"
            onPress={() => router.replace('/theory')}
          />
        </Card>
      </Screen>
    );
  }

  const screenTitle = isFinal ? t('quiz.finalTitle') : mod!.title;
  const screenDetail = isFinal ? t('quiz.finalSubtitle') : mod!.subtitle;
  const headerBadge = isFinal
    ? t('quiz.finalBadge')
    : t('quiz.lessonBadge', { order: mod!.order, total: theoryModules.length });

  const previousSaved = state.quizScores.find((item) => item.quizId === quizId);
  const total = questions.length;
  const answeredCount = questions.filter((q) => answers[q.id] !== undefined).length;
  const remainingCount = total - answeredCount;
  const allAnswered = answeredCount === total && total > 0;
  const safeIndex = Math.max(0, Math.min(currentIndex, Math.max(0, total - 1)));
  const activeQuestion = questions[safeIndex];

  const result = submitted ? gradeQuestions(questions, answers) : null;
  const wrongCount = result ? result.total - result.correct : 0;

  const nextModule = mod
    ? theoryModules.find((item) => item.order === mod.order + 1)
    : undefined;

  function handleSelectOption(questionId: string, optionIndex: number) {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
  }

  function handleSubmit() {
    if (!allAnswered || submitted) return;
    const graded = gradeQuestions(questions, answers);
    setSubmitted(true);
    setReviewFilter('all');
    setSaveError(false);
    saveQuizScore(quizId, graded.correct, graded.total).catch(() => setSaveError(true));
  }

  function handleRetry() {
    setAnswers({});
    setCurrentIndex(0);
    setSubmitted(false);
    setReviewFilter('all');
  }

  const filteredQuestions = result
    ? questions.filter((q) => {
        const isRight = answers[q.id] === q.correctIndex;
        if (reviewFilter === 'wrong') return !isRight;
        if (reviewFilter === 'right') return isRight;
        return true;
      })
    : [];

  return (
    <Screen
      back
      fallback="/theory"
      title={screenTitle}
      detail={screenDetail}
    >
      {/* Top progress / best score summary */}
      <Card style={styles.group}>
        <View style={styles.spread}>
          <Chip tone="primary">{headerBadge}</Chip>
          {previousSaved ? (
            <Chip tone={previousSaved.passed ? 'green' : 'warn'}>
              {t('quiz.bestScore', { pct: previousSaved.bestPercentage })}
            </Chip>
          ) : (
            <Chip tone="neutral">
              {t('quiz.answeredProgress', { answered: answeredCount, total })}
            </Chip>
          )}
        </View>

        {!submitted ? (
          <>
            <View style={styles.spread}>
              <Txt kind="small" color={c.muted}>
                {t('quiz.questionCounter', { current: safeIndex + 1, total })}
              </Txt>
              <Txt kind="small" color={c.primary} style={{ fontWeight: '700' }}>
                {t('quiz.answeredProgress', { answered: answeredCount, total })}
              </Txt>
            </View>
            <ProgressBar value={answeredCount} max={Math.max(1, total)} />

            {/* Interactive 1..10 question pills */}
            <View style={styles.wrap}>
              {questions.map((q, idx) => {
                const isCurrent = idx === safeIndex;
                const isAnswered = answers[q.id] !== undefined;
                const bg = isCurrent
                  ? c.primary
                  : isAnswered
                    ? c.successSoft
                    : c.soft;
                const borderColor = isCurrent
                  ? c.primary
                  : isAnswered
                    ? c.success
                    : c.line;
                const textColor = isCurrent
                  ? c.primaryText
                  : isAnswered
                    ? c.success
                    : c.muted;

                return (
                  <Pressable
                    key={q.id}
                    accessibilityRole="button"
                    accessibilityLabel={t('quiz.questionCounter', { current: idx + 1, total })}
                    accessibilityState={{ selected: isCurrent }}
                    onPress={() => setCurrentIndex(idx)}
                    style={({ pressed }) => ({
                      minWidth: 36,
                      height: 36,
                      paddingHorizontal: 8,
                      borderRadius: 10,
                      borderWidth: 1.5,
                      borderColor,
                      backgroundColor: bg,
                      alignItems: 'center',
                      justifyContent: 'center',
                      opacity: pressed ? 0.78 : 1,
                    })}
                  >
                    <Txt kind="small" color={textColor} style={{ fontWeight: '800' }}>
                      {idx + 1}
                    </Txt>
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : null}
      </Card>

      {/* Active single-question view */}
      {!submitted && activeQuestion ? (
        <Card style={styles.group}>
          <View style={styles.spread}>
            <Chip tone="neutral">
              {t('quiz.questionCounter', { current: safeIndex + 1, total })}
            </Chip>
            <Txt kind="caption" color={c.muted} style={{ flexShrink: 1, textAlign: 'right' }}>
              {activeQuestion.topic}
            </Txt>
          </View>

          <Txt kind="button" style={{ fontSize: 16, lineHeight: 23 }}>
            {activeQuestion.question}
          </Txt>

          <View style={styles.stack}>
            {activeQuestion.options.map((opt, optIdx) => {
              const selectedOpt = answers[activeQuestion.id] === optIdx;
              return (
                <Pressable
                  key={optIdx}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selectedOpt }}
                  onPress={() => handleSelectOption(activeQuestion.id, optIdx)}
                  style={({ pressed }) => ({
                    padding: 13,
                    borderRadius: 12,
                    borderWidth: 1.5,
                    borderColor: selectedOpt ? c.primary : c.line,
                    backgroundColor: selectedOpt ? c.soft : c.surface,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 10,
                    opacity: pressed ? 0.78 : 1,
                  })}
                >
                  <Glyph
                    name={selectedOpt ? 'radiobox-marked' : 'radiobox-blank'}
                    color={selectedOpt ? c.primary : c.muted}
                    size={20}
                  />
                  <Txt
                    kind="small"
                    color={selectedOpt ? c.primary : c.muted}
                    style={{ fontWeight: '800', width: 20 }}
                  >
                    {OPTION_LETTERS[optIdx]}.
                  </Txt>
                  <Txt color={selectedOpt ? c.primary : c.ink} style={styles.flex}>
                    {opt}
                  </Txt>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.wrap}>
            <Button
              label={t('quiz.prevQuestion')}
              icon="arrow-left"
              secondary
              disabled={safeIndex === 0}
              onPress={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
            />
            {safeIndex < total - 1 ? (
              <Button
                label={t('quiz.nextQuestion')}
                icon="arrow-right"
                onPress={() => setCurrentIndex((prev) => Math.min(total - 1, prev + 1))}
              />
            ) : null}
          </View>

          {allAnswered || safeIndex === total - 1 ? (
            <Button
              label={
                allAnswered
                  ? t('quiz.submitReady')
                  : t('quiz.submitRemaining', { left: remainingCount })
              }
              variant="accent"
              fullWidth
              icon="check-circle-outline"
              disabled={!allAnswered}
              onPress={handleSubmit}
            />
          ) : null}
        </Card>
      ) : null}

      {/* Graded result card & answer review */}
      {submitted && saveError ? <ErrorText>{t('quiz.saveError')}</ErrorText> : null}
      {submitted && result ? (
        <>
          <Card
            style={{
              backgroundColor: result.passed ? c.hero : c.warnBg,
              borderColor: result.passed ? c.primary : c.warn,
              gap: 12,
            }}
          >
            <View style={styles.spread}>
              <Chip tone={result.passed ? 'green' : 'warn'}>
                {result.passed ? t('quiz.passedBadge') : t('quiz.failedBadge')}
              </Chip>
              <Txt kind="button" color={result.passed ? c.accent : c.warn}>
                {t('quiz.scoreSummary', { correct: result.correct, total: result.total })}
              </Txt>
            </View>

            <Txt kind="title" color={result.passed ? c.onHero : c.ink} style={{ fontSize: 36, lineHeight: 42 }}>
              {result.percentage}%
            </Txt>

            <Txt color={result.passed ? c.heroText : c.ink}>
              {result.passed ? t('quiz.passMessage') : t('quiz.failMessage')}
            </Txt>

            <View style={styles.wrap}>
              <Button
                label={t('quiz.retry')}
                icon="refresh"
                secondary
                onPress={handleRetry}
              />
              {nextModule ? (
                <Button
                  label={t('quiz.nextLessonQuiz')}
                  variant="accent"
                  icon="arrow-right"
                  onPress={() =>
                    router.replace({ pathname: '/quiz/[id]', params: { id: nextModule.id } })
                  }
                />
              ) : !isFinal ? (
                <Button
                  label={t('quiz.goFinalQuiz')}
                  variant="accent"
                  icon="school-outline"
                  onPress={() =>
                    router.replace({ pathname: '/quiz/[id]', params: { id: 'final' } })
                  }
                />
              ) : null}
              <Button
                label={t('quiz.backToLesson')}
                icon="book-open-outline"
                secondary
                onPress={() =>
                  mod
                    ? router.push({ pathname: '/theory', params: { lesson: mod.id } })
                    : router.push('/theory')
                }
              />
            </View>
          </Card>

          <View style={styles.stack}>
            <Heading title={t('quiz.reviewHeading')} />
            <View style={styles.wrap}>
              <Button
                label={t('quiz.filterAll', { count: result.total })}
                secondary={reviewFilter !== 'all'}
                onPress={() => setReviewFilter('all')}
              />
              <Button
                label={t('quiz.filterWrong', { count: wrongCount })}
                secondary={reviewFilter !== 'wrong'}
                onPress={() => setReviewFilter('wrong')}
              />
              <Button
                label={t('quiz.filterRight', { count: result.correct })}
                secondary={reviewFilter !== 'right'}
                onPress={() => setReviewFilter('right')}
              />
            </View>
          </View>

          <View style={styles.stack}>
            {filteredQuestions.map((q) => {
              const qIdx = questions.findIndex((item) => item.id === q.id);
              const picked = answers[q.id];
              const isCorrect = picked === q.correctIndex;
              return (
                <Card
                  key={q.id}
                  style={{ borderColor: isCorrect ? c.primary : c.error, gap: 10 }}
                >
                  <View style={styles.spread}>
                    <Chip tone={isCorrect ? 'green' : 'error'}>
                      {t('quiz.questionCounter', { current: qIdx + 1, total })} · {q.topic}
                    </Chip>
                    <Txt
                      kind="small"
                      color={isCorrect ? c.primary : c.error}
                      style={{ fontWeight: '700' }}
                    >
                      {isCorrect ? t('quiz.correctTag') : t('quiz.wrongTag')}
                    </Txt>
                  </View>

                  <Txt kind="button">{q.question}</Txt>

                  <View style={styles.stack}>
                    {q.options.map((opt, optIdx) => {
                      const selectedOpt = picked === optIdx;
                      const rightOpt = q.correctIndex === optIdx;
                      const bg = rightOpt
                        ? c.soft
                        : selectedOpt && !rightOpt
                          ? c.errorBg
                          : c.surface;
                      const border = rightOpt
                        ? c.primary
                        : selectedOpt && !rightOpt
                          ? c.error
                          : c.line;
                      const textColor = rightOpt
                        ? c.primary
                        : selectedOpt && !rightOpt
                          ? c.error
                          : c.ink;

                      return (
                        <View
                          key={optIdx}
                          style={{
                            padding: 11,
                            borderRadius: 11,
                            borderWidth: 1.5,
                            borderColor: border,
                            backgroundColor: bg,
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 10,
                          }}
                        >
                          <Glyph
                            name={
                              rightOpt
                                ? 'check-circle'
                                : selectedOpt
                                  ? 'close-circle'
                                  : 'radiobox-blank'
                            }
                            color={
                              rightOpt ? c.primary : selectedOpt ? c.error : c.muted
                            }
                            size={19}
                          />
                          <Txt
                            kind="small"
                            color={textColor}
                            style={{ fontWeight: '700', width: 20 }}
                          >
                            {OPTION_LETTERS[optIdx]}.
                          </Txt>
                          <Txt color={textColor} style={styles.flex}>
                            {opt}
                          </Txt>
                        </View>
                      );
                    })}
                  </View>

                  <View style={{ backgroundColor: c.soft, borderRadius: 10, padding: 10, gap: 4 }}>
                    <Txt kind="small" color={c.primary} style={{ fontWeight: '800' }}>
                      {t('quiz.explanation')}
                    </Txt>
                    <Txt kind="small" color={c.ink}>
                      {q.explanation}
                    </Txt>
                  </View>
                </Card>
              );
            })}
          </View>
        </>
      ) : null}
    </Screen>
  );
}
