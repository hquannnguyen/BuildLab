import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useProgress } from '../../src/data/progress';
import { categories, categoryInfo, getPart } from '../../src/domain/catalog';
import { accuracy, evaluate, grade, localExplanation, scenarios } from '../../src/domain/learning';
import { Button, Card, Chip, Empty, ErrorText, Heading, PartTile, Screen, Txt, styles, useColors } from '../../src/ui/kit';
import { Tutor } from '../../src/ui/Tutor';

export default function PracticeQuestion() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const idx = scenarios.findIndex((item) => item.id === id);
  const scenario = idx >= 0 ? scenarios[idx] : undefined;
  return scenario ? (
    <Question key={id} scenario={scenario} index={idx} />
  ) : (
    <Screen back fallback="/practice" title="Luyện tập">
      <Empty icon="clipboard-outline" title="Không tìm thấy bài" detail="Quay lại danh sách luyện tập." />
    </Screen>
  );
}

function Question({ scenario, index }: { scenario: (typeof scenarios)[number]; index: number }) {
  const { state, saveAttempt } = useProgress();
  const [choice, setChoice] = useState<string>();
  const [feedback, setFeedback] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const c = useColors();
  const score = accuracy(state.attempts);
  const first = state.attempts.find((attempt) => attempt.scenarioId === scenario.id);
  const conflict = evaluate(scenario.selection).find((result) => result.ruleId === scenario.ruleId);

  async function submit() {
    if (!choice) {
      setError('Chọn một phương án trước khi nộp.');
      return;
    }
    if (busy) return;
    setBusy(true);
    setError('');
    const correct = grade(scenario, choice);
    try {
      if (!first) {
        await saveAttempt({ scenarioId: scenario.id, partId: choice, correct, createdAt: Date.now() });
      }
      setFeedback(correct);
    } catch {
      setError('Chưa lưu được kết quả. Thử nộp lại.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen
      back
      fallback="/practice"
      eyebrow={`BÀI ${index + 1}/${scenarios.length} · ${scenario.difficulty.toUpperCase()}`}
      title={scenario.title}
      detail={scenario.prompt}
    >
      <Card style={{ padding: 0, overflow: 'hidden' }}>
        <View style={{ paddingHorizontal: 15, paddingTop: 12, paddingBottom: 6 }}>
          <Txt kind="caption" color={c.muted} style={{ textTransform: 'uppercase', letterSpacing: 0.6 }}>
            Cấu hình cần xử lý
          </Txt>
        </View>
        {categories.map((key, i) => (
          <View
            key={key}
            style={[
              styles.spread,
              {
                paddingHorizontal: 15,
                paddingVertical: 10,
                borderTopWidth: i === 0 ? 1 : 1,
                borderTopColor: c.line,
              },
            ]}
          >
            <Txt kind="small" color={c.muted}>
              {categoryInfo[key].short}
            </Txt>
            <Txt kind="mono" color={c.ink}>
              {getPart(scenario.selection[key])?.name ?? ''}
            </Txt>
          </View>
        ))}
      </Card>

      <View style={styles.stack}>
        <Heading title="Chọn đáp án" />
        {scenario.choices.map((partId) => {
          const part = getPart(partId);
          return (
            part && (
              <PartTile
                key={partId}
                part={part}
                compact
                selected={choice === partId}
                onPress={() => {
                  if (busy || feedback !== null) return;
                  setChoice(partId);
                  setError('');
                }}
              />
            )
          );
        })}
        {error ? <ErrorText>{error}</ErrorText> : null}
        {feedback === null && (
          <Button
            label="Nộp đáp án"
            icon="check"
            fullWidth
            busy={busy}
            onPress={() => {
              void submit();
            }}
          />
        )}
      </View>

      {feedback !== null && conflict?.status === 'conflict' && (
        <View style={styles.stack}>
          <Card
            style={{
              borderColor: feedback ? c.success : c.error,
              borderWidth: 1.5,
              backgroundColor: feedback ? c.successSoft : c.errorBg,
            }}
          >
            <View style={styles.spread}>
              <Chip tone={feedback ? 'success' : 'error'}>{feedback ? 'Đúng' : 'Chưa đúng'}</Chip>
              <Txt kind="mono" color={c.ink}>
                {`Lần đầu: ${first?.correct ? 'Đúng' : 'Sai'} · ${score.correct}/${score.total}`}
              </Txt>
            </View>
            <Txt kind="button" style={{ color: c.ink }}>
              Vì sao?
            </Txt>
            <Txt kind="small" style={{ color: c.ink, lineHeight: 20 }}>
              {localExplanation(conflict, scenario.selection, 'explain')}
            </Txt>
          </Card>

          <Tutor selection={scenario.selection} conflict={conflict} />

          <Button
            label="Thử lại bài này"
            variant="secondary"
            fullWidth
            icon="restart"
            onPress={() => {
              setChoice(undefined);
              setFeedback(null);
              setError('');
            }}
          />
        </View>
      )}
    </Screen>
  );
}
