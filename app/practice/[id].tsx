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
  const scenario = scenarios.find((item) => item.id === id);
  return scenario ? <Question key={id} scenario={scenario} /> : <Screen back fallback="/practice" title="Luyện tập">
    <Empty icon="clipboard-outline" title="Không tìm thấy bài" detail="Quay lại danh sách luyện tập." /></Screen>;
}

function Question({ scenario }: { scenario: typeof scenarios[number] }) {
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
    if (!choice) { setError('Chọn một phương án trước khi nộp.'); return; }
    if (busy) return;
    setBusy(true);
    setError('');
    const correct = grade(scenario, choice);
    try {
      if (!first) await saveAttempt({ scenarioId: scenario.id, partId: choice, correct, createdAt: Date.now() });
      setFeedback(correct);
    } catch { setError('Chưa lưu được kết quả. Thử nộp lại.'); }
    finally { setBusy(false); }
  }
  return <Screen back fallback="/practice" title={scenario.title} detail={scenario.prompt}>
    <Card><Heading title="Cấu hình của bài" />
      {categories.map((key) => <View style={styles.spread} key={key}><Txt kind="small">{categoryInfo[key].short}</Txt>
        <Txt kind="button">{getPart(scenario.selection[key])?.name}</Txt></View>)}
    </Card>
    <View style={styles.stack}>
      <Heading title="Chọn đáp án" />
      {scenario.choices.map((id) => {
        const part = getPart(id);
        return part && <PartTile key={id} part={part} compact selected={choice === id} onPress={() => {
          if (busy || feedback !== null) return;
          setChoice(id); setError('');
        }} />;
      })}
      {error && <ErrorText>{error}</ErrorText>}
      {feedback === null && <Button label="Nộp đáp án" icon="check" busy={busy} onPress={() => { void submit(); }} />}
    </View>
    {feedback !== null && conflict?.status === 'conflict' && <View style={styles.stack}>
      <Card style={{ borderColor: feedback ? c.primary : c.error }}>
        <Chip tone={feedback ? 'green' : 'warn'}>{feedback ? 'Đúng' : 'Chưa đúng'}</Chip>
        <Txt>{localExplanation(conflict, scenario.selection, 'explain')}</Txt>
        <Txt kind="small">Kết quả lần đầu: {first?.correct ? 'Đúng' : 'Sai'}. Tổng điểm: {score.correct}/{score.total} bài.</Txt>
      </Card>
      <Tutor selection={scenario.selection} conflict={conflict} />
      <Button label="Thử lại bài này" secondary icon="restart" onPress={() => { setChoice(undefined); setFeedback(null); setError(''); }} />
    </View>}
  </Screen>;
}
