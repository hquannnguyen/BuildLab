import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { useProgress } from '../../src/data/progress';
import { accuracy, scenarios } from '../../src/domain/learning';
import {
  ActionRow,
  Card,
  Chip,
  Glyph,
  Heading,
  ProgressBar,
  Screen,
  Txt,
  styles,
  useColors,
} from '../../src/ui/kit';

export default function Practice() {
  const router = useRouter();
  const { state } = useProgress();
  const c = useColors();
  const score = accuracy(state.attempts);
  const pct = score.percentage ?? 0;

  return (
    <Screen title="Luyện tập" detail="Tìm lỗi trong cấu hình và chọn cách sửa đúng quy tắc.">
      <Card style={{ backgroundColor: c.hero, borderColor: c.hero, padding: 20, gap: 10 }}>
        <View style={styles.spread}>
          <Txt kind="caption" color={c.heroText} style={{ textTransform: 'uppercase', letterSpacing: 0.7 }}>
            ĐỘ CHÍNH XÁC LẦN ĐẦU
          </Txt>
          <Glyph name="target" color={c.heroText} size={22} />
        </View>
        <Txt kind="display" color={c.onHero} style={{ fontSize: 34, lineHeight: 40 }}>
          {score.percentage === null ? 'Chưa làm' : `${score.percentage}%`}
        </Txt>
        <ProgressBar value={pct} max={100} color="#5EEAD4" trackColor="rgba(255,255,255,0.16)" />
        <Txt kind="small" color={c.heroText}>
          {score.total
            ? `${score.correct}/${score.total} tình huống đúng ngay lần nộp đầu tiên`
            : 'Chỉ số cập nhật sau lần nộp đầu tiên của mỗi bài.'}
        </Txt>
      </Card>

      <View style={styles.stack}>
        <Heading title="Bài tập tìm lỗi" />
        {scenarios.map((scenario) => {
          const result = state.attempts.find((attempt) => attempt.scenarioId === scenario.id);
          return (
            <ActionRow
              key={scenario.id}
              title={scenario.title}
              detail={`${scenario.difficulty} · ${scenario.mode === 'replace' ? 'Chọn linh kiện thay thế' : 'Tìm linh kiện gây lỗi'}`}
              icon={scenario.mode === 'replace' ? 'swap-horizontal' : 'magnify'}
              trailing={
                result ? (
                  <Chip tone={result.correct ? 'success' : 'warn'}>
                    {result.correct ? 'Lần đầu đúng' : 'Đã thử'}
                  </Chip>
                ) : (
                  <Chip tone="neutral">Chưa làm</Chip>
                )
              }
              onPress={() => router.push({ pathname: '/practice/[id]', params: { id: scenario.id } })}
            />
          );
        })}

        <Heading title="Ôn lý thuyết" />
        <ActionRow
          icon="help-circle-outline"
          title="Quizz lý thuyết & Quy trình lắp ráp"
          detail="10 câu trắc nghiệm tổng hợp về linh kiện, sơ đồ quy trình và an toàn lắp máy."
          trailing={<Chip tone="primary">10 câu</Chip>}
          onPress={() => router.push({ pathname: '/theory', params: { tab: 'quiz' } })}
        />
      </View>
    </Screen>
  );
}
