import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import {
  assemblyProcessSteps,
  gradeQuestions,
  gradeTheoryQuiz,
  theoryModules,
  theoryQuiz,
} from '../src/domain/theory';
import type { ProcessStepNode, QuizQuestion, TheoryModule } from '../src/domain/theory';
import { EmbeddedVideo } from '../src/ui/GuideMedia';
import { ProcessFlowDiagram } from '../src/ui/ProcessFlowDiagram';
import { getPhoto, getStageVisual } from '../src/ui/partMedia';
import { Button, Card, Chip, Glyph, Heading, Screen, Txt, styles, useColors } from '../src/ui/kit';

type TheoryTab = 'lessons' | 'process' | 'quiz';

function QuizList({
  questions,
  answers,
  submitted,
  onSelect,
}: {
  questions: readonly QuizQuestion[];
  answers: Readonly<Record<string, number>>;
  submitted: boolean;
  onSelect(questionId: string, optionIndex: number): void;
}) {
  const c = useColors();
  return (
    <View style={styles.stack}>
      {questions.map((q, qIdx) => {
        const picked = answers[q.id];
        const isCorrect = picked === q.correctIndex;
        return (
          <Card
            key={q.id}
            style={
              submitted
                ? { borderColor: isCorrect ? c.primary : c.error }
                : undefined
            }
          >
            <View style={styles.spread}>
              <Chip tone={submitted ? (isCorrect ? 'green' : 'error') : 'neutral'}>
                Câu {qIdx + 1}/{questions.length} · {q.topic}
              </Chip>
              {submitted && (
                <Txt kind="small" color={isCorrect ? c.primary : c.error} style={{ fontWeight: '700' }}>
                  {isCorrect ? 'Đúng' : 'Chưa đúng'}
                </Txt>
              )}
            </View>

            <Txt kind="button">{q.question}</Txt>

            <View style={styles.stack}>
              {q.options.map((opt, optIdx) => {
                const selectedOpt = picked === optIdx;
                const rightOpt = q.correctIndex === optIdx;

                let bg = c.surface;
                let border = c.line;
                let textColor = c.ink;

                if (submitted) {
                  if (rightOpt) {
                    bg = c.soft;
                    border = c.primary;
                    textColor = c.primary;
                  } else if (selectedOpt && !rightOpt) {
                    bg = c.errorBg;
                    border = c.error;
                    textColor = c.error;
                  }
                } else if (selectedOpt) {
                  bg = c.soft;
                  border = c.primary;
                  textColor = c.primary;
                }

                return (
                  <Pressable
                    key={optIdx}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selectedOpt, disabled: submitted }}
                    disabled={submitted}
                    onPress={() => onSelect(q.id, optIdx)}
                    style={({ pressed }) => ({
                      padding: 12,
                      borderRadius: 11,
                      borderWidth: 1.5,
                      borderColor: border,
                      backgroundColor: bg,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 10,
                      opacity: pressed && !submitted ? 0.72 : 1,
                    })}
                  >
                    <Glyph
                      name={
                        submitted
                          ? rightOpt
                            ? 'check-circle'
                            : selectedOpt
                              ? 'close-circle'
                              : 'radiobox-blank'
                          : selectedOpt
                            ? 'radiobox-marked'
                            : 'radiobox-blank'
                      }
                      color={
                        submitted
                          ? rightOpt
                            ? c.primary
                            : selectedOpt
                              ? c.error
                              : c.muted
                          : selectedOpt
                            ? c.primary
                            : c.muted
                      }
                      size={20}
                    />
                    <Txt color={textColor} style={styles.flex}>
                      {opt}
                    </Txt>
                  </Pressable>
                );
              })}
            </View>

            {submitted && (
              <View style={{ backgroundColor: c.soft, borderRadius: 10, padding: 10, gap: 4 }}>
                <Txt kind="small" color={c.primary} style={{ fontWeight: '800' }}>
                  Giải thích
                </Txt>
                <Txt kind="small" color={c.ink}>
                  {q.explanation}
                </Txt>
              </View>
            )}
          </Card>
        );
      })}
    </View>
  );
}

export default function TheoryScreen() {
  const params = useLocalSearchParams<{ tab?: string }>();
  const initialTab: TheoryTab =
    params.tab === 'process' ? 'process' : params.tab === 'quiz' ? 'quiz' : 'lessons';

  const c = useColors();
  const router = useRouter();

  const [tab, setTab] = useState<TheoryTab>(initialTab);
  const [moduleIndex, setModuleIndex] = useState(0);
  const [readIds, setReadIds] = useState<TheoryModule['id'][]>([]);
  const [lessonAnswers, setLessonAnswers] = useState<Record<string, number>>({});
  const [lessonSubmitted, setLessonSubmitted] = useState<Record<string, boolean>>({});
  const [selectedStep, setSelectedStep] = useState<ProcessStepNode>(assemblyProcessSteps[0]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const activeModule = theoryModules[moduleIndex] ?? theoryModules[0];
  const primaryPhoto = getPhoto(activeModule.primaryPhoto);
  const secondaryPhoto = activeModule.secondaryPhoto ? getPhoto(activeModule.secondaryPhoto) : null;

  const lessonAnsweredCount = activeModule.quiz.filter((q) => lessonAnswers[q.id] !== undefined).length;
  const isLessonQuizSubmitted = Boolean(lessonSubmitted[activeModule.id]);
  const lessonQuizResult = isLessonQuizSubmitted
    ? gradeQuestions(activeModule.quiz, lessonAnswers)
    : null;

  const answeredCount = Object.keys(answers).length;
  const quizResult = submitted ? gradeTheoryQuiz(answers) : null;

  function markReadAndAdvance() {
    if (!readIds.includes(activeModule.id)) {
      setReadIds((prev) => [...prev, activeModule.id]);
    }
    if (moduleIndex < theoryModules.length - 1) {
      setModuleIndex(moduleIndex + 1);
    } else {
      setTab('process');
    }
  }

  function resetQuiz() {
    setAnswers({});
    setSubmitted(false);
  }

  return (
    <Screen
      back
      fallback="/"
      title="Học lý thuyết & Quy trình"
      detail="Bài học theo chuẩn MSI PRO B660M-A DDR4: lý thuyết, sơ đồ mạch, video, quy trình và quizz."
    >
      <Card>
        <View style={styles.spread}>
          <Chip tone={readIds.length === theoryModules.length ? 'green' : 'neutral'}>
            Đã học {readIds.length}/{theoryModules.length} bài
          </Chip>
          <Chip tone={quizResult ? (quizResult.passed ? 'green' : 'warn') : 'neutral'}>
            {quizResult
              ? `Quizz tổng: ${quizResult.correct}/${quizResult.total} (${quizResult.percentage}%)`
              : `Quizz tổng: ${answeredCount}/${theoryQuiz.length} câu`}
          </Chip>
        </View>
        <View
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: theoryModules.length, now: readIds.length }}
          style={{ height: 8, backgroundColor: c.soft, borderRadius: 5, overflow: 'hidden' }}
        >
          <View
            style={{
              height: '100%',
              width: `${(readIds.length * 100) / theoryModules.length}%`,
              backgroundColor: c.primary,
            }}
          />
        </View>
      </Card>

      <View style={styles.wrap}>
        <Button
          label={`Bài học (${theoryModules.length})`}
          icon="book-open-variant"
          secondary={tab !== 'lessons'}
          onPress={() => setTab('lessons')}
        />
        <Button
          label="Sơ đồ quy trình"
          icon="sitemap-outline"
          secondary={tab !== 'process'}
          onPress={() => setTab('process')}
        />
        <Button
          label={`Quizz tổng (${theoryQuiz.length} câu)`}
          icon="help-circle-outline"
          secondary={tab !== 'quiz'}
          onPress={() => setTab('quiz')}
        />
      </View>

      {tab === 'lessons' && (
        <View style={styles.group}>
          <View style={styles.wrap}>
            {theoryModules.map((item, idx) => {
              const active = idx === moduleIndex;
              const done = readIds.includes(item.id);
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => setModuleIndex(idx)}
                  style={({ pressed }) => ({
                    paddingHorizontal: 11,
                    paddingVertical: 9,
                    borderRadius: 11,
                    borderWidth: 1.5,
                    borderColor: active ? c.primary : c.line,
                    backgroundColor: active ? c.soft : c.surface,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    opacity: pressed ? 0.72 : 1,
                  })}
                >
                  {done && <Glyph name="check-circle" color={c.primary} size={16} />}
                  <Txt kind="small" color={active ? c.primary : c.ink} style={{ fontWeight: '700' }}>
                    {item.order}. {item.title.split(' (')[0].replace(' MSI PRO B660M-A DDR4', '')}
                  </Txt>
                </Pressable>
              );
            })}
          </View>

          <Card style={styles.group}>
            <View style={styles.spread}>
              <Chip tone="green">
                Bài {activeModule.order}/{theoryModules.length}
              </Chip>
              <Chip tone="neutral">{activeModule.manualRef}</Chip>
            </View>
            <View style={{ gap: 4 }}>
              <Txt kind="heading">{activeModule.title}</Txt>
              <Txt kind="muted">{activeModule.subtitle}</Txt>
            </View>

            <View style={{ gap: 6 }}>
              <Image
                source={primaryPhoto.source}
                accessibilityLabel={primaryPhoto.label}
                resizeMode="contain"
                style={{
                  width: '100%',
                  height: 196,
                  borderRadius: 12,
                  backgroundColor: c.soft,
                }}
              />
              <Txt kind="small">
                {primaryPhoto.label} · {primaryPhoto.author}
              </Txt>
            </View>

            {secondaryPhoto && (
              <View style={{ gap: 6 }}>
                <Image
                  source={secondaryPhoto.source}
                  accessibilityLabel={secondaryPhoto.label}
                  resizeMode="contain"
                  style={{
                    width: '100%',
                    height: 162,
                    borderRadius: 12,
                    backgroundColor: c.soft,
                  }}
                />
                <Txt kind="small">
                  {activeModule.secondaryCaption ?? secondaryPhoto.label}
                </Txt>
              </View>
            )}

            <Txt>{activeModule.summary}</Txt>

            {activeModule.sections.map((sec) => {
              const secAsset = sec.image ? getStageVisual(sec.image.key) : null;
              return (
                <View
                  key={sec.id}
                  style={{
                    backgroundColor: c.soft,
                    borderRadius: 13,
                    borderWidth: 1,
                    borderColor: c.line,
                    padding: 13,
                    gap: 9,
                  }}
                >
                  <Txt kind="button" color={c.primary}>
                    {sec.title}
                  </Txt>
                  <Txt>{sec.body}</Txt>
                  {sec.bullets.map((point, idx) => (
                    <View key={idx} style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
                      <Txt kind="button" color={c.primary}>
                        •
                      </Txt>
                      <Txt style={styles.flex}>{point}</Txt>
                    </View>
                  ))}
                  {sec.image && secAsset && (
                    <View style={{ gap: 6, marginTop: 4 }}>
                      <Image
                        source={secAsset.source}
                        accessibilityLabel={secAsset.label}
                        resizeMode="contain"
                        style={{
                          width: '100%',
                          height: 256,
                          borderRadius: 10,
                          backgroundColor: '#FFFFFF',
                        }}
                      />
                      <Txt kind="small">{sec.image.caption}</Txt>
                    </View>
                  )}
                </View>
              );
            })}

            <View style={{ gap: 8 }}>
              <Txt kind="button">Thông số & điểm nhận biết cần nhớ</Txt>
              {activeModule.specsToCheck.map((spec) => (
                <View
                  key={spec.label}
                  style={[
                    styles.spread,
                    {
                      borderTopWidth: 1,
                      borderColor: c.line,
                      paddingTop: 8,
                    },
                  ]}
                >
                  <Txt kind="muted">{spec.label}</Txt>
                  <Txt kind="button" style={{ flexShrink: 1, textAlign: 'right' }}>
                    {spec.value}
                  </Txt>
                </View>
              ))}
            </View>

            <View style={{ backgroundColor: c.warnBg, borderRadius: 12, padding: 12, gap: 4 }}>
              <View style={styles.row}>
                <Glyph name="alert-circle-outline" color={c.warn} size={18} />
                <Txt kind="button" color={c.warn}>
                  Lỗi thường gặp cần tránh
                </Txt>
              </View>
              <Txt>{activeModule.commonMistake}</Txt>
            </View>

            <View style={{ gap: 6 }}>
              <EmbeddedVideo videoId={activeModule.video.id} title={activeModule.video.title} />
            </View>

            <View style={{ gap: 10, borderTopWidth: 1, borderColor: c.line, paddingTop: 12 }}>
              <View style={styles.spread}>
                <Txt kind="heading">Quizz nhanh của Bài {activeModule.order}</Txt>
                {lessonQuizResult && (
                  <Chip tone={lessonQuizResult.passed ? 'green' : 'warn'}>
                    {lessonQuizResult.correct}/{lessonQuizResult.total} đúng
                  </Chip>
                )}
              </View>
              <QuizList
                questions={activeModule.quiz}
                answers={lessonAnswers}
                submitted={isLessonQuizSubmitted}
                onSelect={(qid, optIdx) =>
                  setLessonAnswers((prev) => ({ ...prev, [qid]: optIdx }))
                }
              />
              {!isLessonQuizSubmitted ? (
                <Button
                  label={
                    lessonAnsweredCount < activeModule.quiz.length
                      ? `Trả lời đủ ${activeModule.quiz.length} câu (${lessonAnsweredCount}/${activeModule.quiz.length})`
                      : 'Kiểm tra đáp án bài học'
                  }
                  icon="check-circle-outline"
                  disabled={lessonAnsweredCount < activeModule.quiz.length}
                  onPress={() =>
                    setLessonSubmitted((prev) => ({ ...prev, [activeModule.id]: true }))
                  }
                />
              ) : (
                <Button
                  label="Làm lại quizz bài này"
                  secondary
                  onPress={() => {
                    setLessonSubmitted((prev) => ({ ...prev, [activeModule.id]: false }));
                    setLessonAnswers((prev) => {
                      const next = { ...prev };
                      for (const q of activeModule.quiz) delete next[q.id];
                      return next;
                    });
                  }}
                />
              )}
            </View>

            <View style={styles.wrap}>
              {moduleIndex > 0 && (
                <Button
                  label="Bài trước"
                  secondary
                  onPress={() => setModuleIndex(moduleIndex - 1)}
                />
              )}
              <Button
                label="Mở PDF MSI"
                icon="file-pdf-box"
                secondary
                onPress={() => router.push({ pathname: '/guides', params: { guide: 'msi' } })}
              />
              <Button
                label={
                  moduleIndex < theoryModules.length - 1
                    ? 'Đã học xong · Sang bài tiếp'
                    : 'Hoàn thành · Xem sơ đồ quy trình'
                }
                icon="arrow-right"
                onPress={markReadAndAdvance}
              />
            </View>
          </Card>
        </View>
      )}

      {tab === 'process' && (
        <View style={styles.group}>
          <Card style={styles.group}>
            <Heading title="Sơ đồ quy trình lắp ráp chuẩn (4 giai đoạn)" />
            <Txt kind="muted">
              Chạm vào từng bước trong sơ đồ luồng dưới đây để xem sơ đồ MSI, ảnh minh họa, thao tác và lưu ý kỹ thuật.
            </Txt>
            <ProcessFlowDiagram selectedId={selectedStep.id} onSelect={setSelectedStep} />
          </Card>

          <Card style={styles.group}>
            <View style={styles.spread}>
              <Chip tone="green">{selectedStep.phaseLabel}</Chip>
              <Txt kind="small" color={c.muted}>
                Bước {selectedStep.stepNumber}/{assemblyProcessSteps.length}
              </Txt>
            </View>
            <Txt kind="heading">{selectedStep.title}</Txt>
            <Txt>{selectedStep.summary}</Txt>

            <View style={{ gap: 10 }}>
              {selectedStep.visuals.map((visual) => {
                const asset = getStageVisual(visual.key);
                const isMsi = visual.key.startsWith('msi_');
                return (
                  <View key={visual.key} style={{ gap: 6 }}>
                    <Image
                      source={asset.source}
                      accessibilityLabel={asset.label}
                      resizeMode="contain"
                      style={{
                        width: '100%',
                        height: isMsi ? 250 : 184,
                        borderRadius: 12,
                        backgroundColor: isMsi ? '#FFFFFF' : c.soft,
                      }}
                    />
                    <Txt kind="small">{visual.caption}</Txt>
                  </View>
                );
              })}
            </View>

            <View style={{ backgroundColor: c.soft, borderRadius: 12, padding: 12, gap: 8 }}>
              <Txt kind="button" color={c.primary}>
                Trình tự thao tác
              </Txt>
              {selectedStep.checklist.map((item, idx) => (
                <View key={idx} style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
                  <Glyph name="check" color={c.primary} size={18} />
                  <Txt style={styles.flex}>{item}</Txt>
                </View>
              ))}
            </View>

            <View style={{ backgroundColor: c.warnBg, borderRadius: 12, padding: 12, gap: 4 }}>
              <View style={styles.row}>
                <Glyph name="shield-alert-outline" color={c.warn} size={18} />
                <Txt kind="button" color={c.warn}>
                  Lưu ý an toàn
                </Txt>
              </View>
              <Txt>{selectedStep.caution}</Txt>
            </View>

            <View style={styles.wrap}>
              {selectedStep.stepNumber > 1 && (
                <Button
                  label="Bước trước"
                  secondary
                  onPress={() =>
                    setSelectedStep(assemblyProcessSteps[selectedStep.stepNumber - 2])
                  }
                />
              )}
              {selectedStep.stepNumber < assemblyProcessSteps.length ? (
                <Button
                  label="Bước tiếp theo"
                  icon="arrow-right"
                  onPress={() => setSelectedStep(assemblyProcessSteps[selectedStep.stepNumber])}
                />
              ) : (
                <Button
                  label="Làm bài Quizz tổng hợp"
                  icon="help-circle-outline"
                  onPress={() => setTab('quiz')}
                />
              )}
            </View>
          </Card>
        </View>
      )}

      {tab === 'quiz' && (
        <View style={styles.group}>
          {quizResult && (
            <Card
              style={{
                backgroundColor: quizResult.passed ? c.hero : c.warnBg,
                borderColor: quizResult.passed ? c.primary : c.warn,
                gap: 10,
              }}
            >
              <View style={styles.spread}>
                <Chip tone={quizResult.passed ? 'green' : 'warn'}>
                  {quizResult.passed ? 'Đạt kiểm tra lý thuyết' : 'Cần ôn lại thêm'}
                </Chip>
                <Txt kind="button" color={quizResult.passed ? c.accent : c.warn}>
                  {quizResult.correct}/{quizResult.total} câu đúng
                </Txt>
              </View>
              <Txt kind="title" color={quizResult.passed ? '#F0FCF2' : c.ink}>
                {quizResult.percentage}%
              </Txt>
              <Txt color={quizResult.passed ? c.heroText : c.ink}>
                {quizResult.passed
                  ? 'Bạn đã nắm vững lý thuyết linh kiện, tài liệu MSI PRO B660M-A DDR4 và quy trình lắp ráp chuẩn (mức đạt >= 70%). Hãy thử thực hành lắp mô hình 3D!'
                  : 'Bạn cần đạt tối thiểu 70% (7/10 câu). Hãy xem giải thích chi tiết bên dưới và ôn lại các bài chưa chắc.'}
              </Txt>
              <View style={styles.wrap}>
                <Button label="Làm lại Quizz" secondary onPress={resetQuiz} />
                <Button
                  label="Mở mô hình PC 3D"
                  icon="cube-outline"
                  onPress={() => router.push('/pc3d')}
                />
              </View>
            </Card>
          )}

          {!quizResult && (
            <Card>
              <Txt kind="heading">Bài kiểm tra tổng hợp sau lý thuyết</Txt>
              <Txt kind="muted">
                Chọn đáp án đúng nhất cho {theoryQuiz.length} câu hỏi về cấu tạo linh kiện, sơ đồ MSI PRO B660M-A DDR4 và quy trình lắp ráp. Mức đạt yêu cầu: 7/10 câu (70%).
              </Txt>
            </Card>
          )}

          <QuizList
            questions={theoryQuiz}
            answers={answers}
            submitted={submitted}
            onSelect={(qid, optIdx) =>
              setAnswers((prev) => ({ ...prev, [qid]: optIdx }))
            }
          />

          {!submitted && (
            <View style={styles.stack}>
              <Button
                label={
                  answeredCount < theoryQuiz.length
                    ? `Trả lời đủ ${theoryQuiz.length} câu để nộp (${answeredCount}/${theoryQuiz.length})`
                    : 'Nộp bài Quizz & Xem điểm'
                }
                icon="check-circle-outline"
                disabled={answeredCount < theoryQuiz.length}
                onPress={() => setSubmitted(true)}
              />
            </View>
          )}
        </View>
      )}
    </Screen>
  );
}
