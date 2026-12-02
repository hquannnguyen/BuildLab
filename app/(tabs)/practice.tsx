import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { useProgress } from '../../src/data/progress';
import { accuracy, scenarios } from '../../src/domain/learning';
import { ActionRow, Card, Chip, Glyph, Heading, Screen, Txt, styles, useColors } from '../../src/ui/kit';

export default function Practice() {
  const router = useRouter();
  const { state } = useProgress();
  const c = useColors();
  const score = accuracy(state.attempts);
  return <Screen title="Luyện tập" detail="Phân tích một cấu hình lỗi và chọn cách sửa.">
    <Card style={{ backgroundColor: c.hero, padding: 18, gap: 8 }}>
      <View style={styles.row}><Glyph name="target" color={c.accent} /><Txt kind="button" color={c.accent}>Độ chính xác lần đầu</Txt></View>
      <Txt kind="title" color="#F0FCF2">{score.percentage === null ? 'Chưa có lượt làm' : `${score.percentage}%`}</Txt>
      <Txt kind="small" color={c.heroText}>{score.total ? `${score.correct}/${score.total} bài đúng ngay lần đầu` : 'Chỉ số xuất hiện sau lần nộp đầu tiên.'}</Txt>
    </Card>
    <View style={styles.stack}>
      <Heading title="Bài thực hành" />
      {scenarios.map((scenario) => {
        const result = state.attempts.find((attempt) => attempt.scenarioId === scenario.id);
        return <ActionRow key={scenario.id} title={scenario.title} detail={`${scenario.difficulty} · ${scenario.mode === 'replace' ? 'Chọn linh kiện thay thế' : 'Tìm linh kiện gây lỗi'}`}
          icon={scenario.mode === 'replace' ? 'swap-horizontal' : 'magnify'} trailing={result
            ? <Chip tone={result.correct ? 'green' : 'warn'}>{result.correct ? 'Lần đầu đúng' : 'Đã thử'}</Chip> : undefined}
          onPress={() => router.push({ pathname: '/practice/[id]', params: { id: scenario.id } })} />;
      })}
      <ActionRow icon="help-circle-outline" title="Quizz lý thuyết & Quy trình lắp ráp"
        detail="10 câu trắc nghiệm tổng hợp về linh kiện, sơ đồ quy trình và an toàn lắp máy."
        onPress={() => router.push({ pathname: '/theory', params: { tab: 'quiz' } })} />
    </View>
  </Screen>;
}
