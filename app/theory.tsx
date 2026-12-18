import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { useProgress } from '../src/data/progress';
import {
  assemblyProcessSteps,
  theoryModules,
  theoryQuiz,
} from '../src/domain/theory';
import type { ProcessStepNode, TheoryModule } from '../src/domain/theory';
import { useI18n } from '../src/ui/i18n';
import { EmbeddedVideo } from '../src/ui/GuideMedia';
import { ProcessFlowDiagram } from '../src/ui/ProcessFlowDiagram';
import { getPhoto, getStageVisual } from '../src/ui/partMedia';
import { ActionRow, Button, Card, Chip, Glyph, Heading, Screen, Txt, styles, useColors } from '../src/ui/kit';

type TheoryTab = 'lessons' | 'process' | 'quiz';

export default function TheoryScreen() {
  const params = useLocalSearchParams<{ tab?: string; lesson?: string }>();
  const initialTab: TheoryTab =
    params.tab === 'process' ? 'process' : params.tab === 'quiz' ? 'quiz' : 'lessons';
  const initialModuleIndex = Math.max(
    0,
    theoryModules.findIndex((mod) => mod.id === params.lesson),
  );

  const c = useColors();
  const router = useRouter();
  const { state } = useProgress();
  const { t, isEn } = useI18n();

  const [tab, setTab] = useState<TheoryTab>(initialTab);
  const [moduleIndex, setModuleIndex] = useState(initialModuleIndex);
  const [readIds, setReadIds] = useState<TheoryModule['id'][]>([]);
  const [selectedStep, setSelectedStep] = useState<ProcessStepNode>(assemblyProcessSteps[0]);

  useEffect(() => {
    if (params.lesson) {
      const idx = theoryModules.findIndex((mod) => mod.id === params.lesson);
      if (idx >= 0) {
        setModuleIndex(idx);
        setTab('lessons');
      }
    }
  }, [params.lesson]);

  const activeModule = theoryModules[moduleIndex] ?? theoryModules[0];
  const primaryPhoto = getPhoto(activeModule.primaryPhoto);
  const secondaryPhoto = activeModule.secondaryPhoto ? getPhoto(activeModule.secondaryPhoto) : null;

  const scoreById = new Map(state.quizScores.map((s) => [s.quizId, s]));
  const activeSaved = scoreById.get(activeModule.id);
  const finalSaved = scoreById.get('final');
  const passedLessonCount = theoryModules.filter((m) => scoreById.get(m.id)?.passed).length;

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

  return (
    <Screen
      back
      fallback="/"
      title="Học lý thuyết & Quy trình"
      detail="Bài học theo chuẩn MSI PRO B660M-A DDR4: lý thuyết, sơ đồ mạch, video, quy trình và quiz 10 câu từng bài."
    >
      <Card>
        <View style={styles.spread}>
          <Chip tone={readIds.length === theoryModules.length ? 'green' : 'neutral'}>
            {isEn
              ? `Read ${readIds.length}/${theoryModules.length}`
              : `Đã học ${readIds.length}/${theoryModules.length} bài`}
          </Chip>
          <Chip tone={passedLessonCount === theoryModules.length ? 'green' : 'neutral'}>
            {isEn
              ? `Quizes passed: ${passedLessonCount}/${theoryModules.length}`
              : `Quiz bài học: ${passedLessonCount}/${theoryModules.length} đạt`}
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
          label={isEn ? `Lessons (${theoryModules.length})` : `Bài học (${theoryModules.length})`}
          icon="book-open-variant"
          secondary={tab !== 'lessons'}
          onPress={() => setTab('lessons')}
        />
        <Button
          label={isEn ? 'Process Flow' : 'Sơ đồ quy trình'}
          icon="sitemap-outline"
          secondary={tab !== 'process'}
          onPress={() => setTab('process')}
        />
        <Button
          label={
            isEn
              ? `Quizes (${theoryModules.length + 1})`
              : `Quiz (${theoryModules.length} bài + Tổng)`
          }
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
              const modScore = scoreById.get(item.id);
              const done = readIds.includes(item.id) || Boolean(modScore?.passed);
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
                  {done ? <Glyph name="check-circle" color={c.primary} size={16} /> : null}
                  <Txt kind="small" color={active ? c.primary : c.ink} style={{ fontWeight: '700' }}>
                    {item.order}. {item.title.split(' (')[0].replace(' MSI PRO B660M-A DDR4', '')}
                    {modScore ? ` · ${modScore.correct}/${modScore.total}` : ''}
                  </Txt>
                </Pressable>
              );
            })}
          </View>

          <Card style={styles.group}>
            <View style={styles.spread}>
              <Chip tone="green">
                {t('quiz.lessonBadge', { order: activeModule.order, total: theoryModules.length })}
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

            {secondaryPhoto ? (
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
            ) : null}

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
                  {sec.image && secAsset ? (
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
                  ) : null}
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

            {/* Dedicated Separate-Page Quiz Launcher Card */}
            <View
              style={{
                backgroundColor: c.soft,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: c.line,
                padding: 14,
                gap: 10,
              }}
            >
              <View style={styles.spread}>
                <Txt kind="heading" style={{ flexShrink: 1 }}>
                  {t('quiz.lessonQuizCardTitle', {
                    order: activeModule.order,
                    count: activeModule.quiz.length,
                  })}
                </Txt>
                {activeSaved ? (
                  <Chip tone={activeSaved.passed ? 'green' : 'warn'}>
                    {activeSaved.passed
                      ? t('quiz.passedShort', {
                          correct: activeSaved.correct,
                          total: activeSaved.total,
                        })
                      : t('quiz.failedShort', {
                          correct: activeSaved.correct,
                          total: activeSaved.total,
                          pct: activeSaved.percentage,
                        })}
                  </Chip>
                ) : (
                  <Chip tone="neutral">{t('quiz.notTaken')}</Chip>
                )}
              </View>
              <Txt kind="small" color={c.muted}>
                {t('quiz.lessonQuizCardHint')}
              </Txt>
              <Button
                variant="accent"
                fullWidth
                icon="help-circle-outline"
                label={
                  activeSaved
                    ? t('quiz.retakeLessonQuiz', {
                        order: activeModule.order,
                        count: activeModule.quiz.length,
                      })
                    : t('quiz.startLessonQuiz', {
                        order: activeModule.order,
                        count: activeModule.quiz.length,
                      })
                }
                onPress={() =>
                  router.push({ pathname: '/quiz/[id]', params: { id: activeModule.id } })
                }
              />
            </View>

            <View style={styles.wrap}>
              {moduleIndex > 0 ? (
                <Button
                  label="Bài trước"
                  secondary
                  onPress={() => setModuleIndex(moduleIndex - 1)}
                />
              ) : null}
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
                  label="Làm bài Quiz tổng hợp"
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
          <Card style={styles.group}>
            <View style={styles.spread}>
              <Txt kind="heading">{t('quiz.hubTitle')}</Txt>
              <Chip tone={passedLessonCount === theoryModules.length ? 'green' : 'primary'}>
                {passedLessonCount}/{theoryModules.length}
              </Chip>
            </View>
            <Txt kind="muted">{t('quiz.hubDetail')}</Txt>
            <Button
              variant="accent"
              fullWidth
              icon="school-outline"
              label={t('quiz.finalQuizOpen', { count: theoryQuiz.length })}
              onPress={() => router.push({ pathname: '/quiz/[id]', params: { id: 'final' } })}
            />
          </Card>

          <View style={styles.stack}>
            {theoryModules.map((mod) => {
              const saved = scoreById.get(mod.id);
              return (
                <ActionRow
                  key={mod.id}
                  icon="help-circle-outline"
                  title={`${isEn ? 'Lesson' : 'Bài'} ${mod.order} · ${mod.title}`}
                  detail={
                    saved
                      ? `${mod.quiz.length} ${isEn ? 'questions' : 'câu'} · ${t('quiz.bestScore', { pct: saved.bestPercentage })}`
                      : `${mod.quiz.length} ${isEn ? 'questions' : 'câu'} · ${t('quiz.notTaken')}`
                  }
                  trailing={
                    <Chip tone={saved ? (saved.passed ? 'green' : 'warn') : 'neutral'}>
                      {saved
                        ? saved.passed
                          ? t('quiz.passedShort', { correct: saved.correct, total: saved.total })
                          : t('quiz.failedShort', {
                              correct: saved.correct,
                              total: saved.total,
                              pct: saved.percentage,
                            })
                        : t('learn.theoryQuizCount', { count: mod.quiz.length })}
                    </Chip>
                  }
                  onPress={() => router.push({ pathname: '/quiz/[id]', params: { id: mod.id } })}
                />
              );
            })}

            <ActionRow
              icon="trophy-outline"
              title={t('quiz.finalTitle')}
              detail={
                finalSaved
                  ? `${theoryQuiz.length} ${isEn ? 'questions' : 'câu'} · ${t('quiz.bestScore', { pct: finalSaved.bestPercentage })}`
                  : t('quiz.finalSubtitle')
              }
              trailing={
                <Chip tone={finalSaved ? (finalSaved.passed ? 'green' : 'warn') : 'primary'}>
                  {finalSaved
                    ? finalSaved.passed
                      ? t('quiz.passedShort', { correct: finalSaved.correct, total: finalSaved.total })
                      : t('quiz.failedShort', {
                          correct: finalSaved.correct,
                          total: finalSaved.total,
                          pct: finalSaved.percentage,
                        })
                    : t('learn.theoryQuizCount', { count: theoryQuiz.length })}
                </Chip>
              }
              onPress={() => router.push({ pathname: '/quiz/[id]', params: { id: 'final' } })}
            />
          </View>
        </View>
      )}
    </Screen>
  );
}
