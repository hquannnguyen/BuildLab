import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { useProgress } from '../../src/data/progress';
import { accuracy, scenarios } from '../../src/domain/learning';
import { useI18n } from '../../src/ui/i18n';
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
  const { t, scenarioTitle, scenarioDifficulty } = useI18n();
  const c = useColors();
  const score = accuracy(state.attempts);
  const pct = score.percentage ?? 0;

  return (
    <Screen title={t('practice.title')} detail={t('practice.detail')}>
      <Card style={{ backgroundColor: c.hero, borderColor: c.hero, padding: 20, gap: 10 }}>
        <View style={styles.spread}>
          <Txt kind="caption" color={c.heroText} style={{ textTransform: 'uppercase', letterSpacing: 0.7 }}>
            {t('practice.accuracyEyebrow')}
          </Txt>
          <Glyph name="target" color={c.heroText} size={22} />
        </View>
        <Txt kind="display" color={c.onHero} style={{ fontSize: 34, lineHeight: 40 }}>
          {score.percentage === null ? t('practice.notTried') : `${score.percentage}%`}
        </Txt>
        <ProgressBar value={pct} max={100} color="#5EEAD4" trackColor="rgba(255,255,255,0.16)" />
        <Txt kind="small" color={c.heroText}>
          {score.total
            ? t('practice.accuracySub', { correct: score.correct, total: score.total })
            : t('practice.accuracyEmpty')}
        </Txt>
      </Card>

      <View style={styles.stack}>
        <Heading title={t('practice.scenariosHeading')} />
        {scenarios.map((scenario) => {
          const result = state.attempts.find((attempt) => attempt.scenarioId === scenario.id);
          return (
            <ActionRow
              key={scenario.id}
              title={scenarioTitle(scenario.id)}
              detail={`${scenarioDifficulty(scenario.difficulty)} · ${scenario.mode === 'replace' ? t('practice.modeReplace') : t('practice.modeIdentify')}`}
              icon={scenario.mode === 'replace' ? 'swap-horizontal' : 'magnify'}
              trailing={
                result ? (
                  <Chip tone={result.correct ? 'success' : 'warn'}>
                    {result.correct ? t('practice.firstPass') : t('practice.tried')}
                  </Chip>
                ) : (
                  <Chip tone="neutral">{t('practice.unattempted')}</Chip>
                )
              }
              onPress={() => router.push({ pathname: '/practice/[id]', params: { id: scenario.id } })}
            />
          );
        })}

        <Heading title={t('practice.reviewHeading')} />
        <ActionRow
          icon="help-circle-outline"
          title={t('practice.quizTitle')}
          detail={t('practice.quizDetail')}
          trailing={<Chip tone="primary">{t('practice.quizChip')}</Chip>}
          onPress={() => router.push({ pathname: '/theory', params: { tab: 'quiz' } })}
        />
      </View>
    </Screen>
  );
}
