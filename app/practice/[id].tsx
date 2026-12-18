import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useProgress } from '../../src/data/progress';
import { categories, getCatalogPart, getPart, optionalCategories } from '../../src/domain/catalog';
import { accuracy, evaluate, grade, localExplanation, scenarios } from '../../src/domain/learning';
import { useI18n } from '../../src/ui/i18n';
import { Button, Card, Chip, Empty, ErrorText, Heading, PartTile, Screen, Txt, styles, useColors } from '../../src/ui/kit';
import { Tutor } from '../../src/ui/Tutor';

export default function PracticeQuestion() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useI18n();
  const idx = scenarios.findIndex((item) => item.id === id);
  const scenario = idx >= 0 ? scenarios[idx] : undefined;
  return scenario ? (
    <Question key={id} scenario={scenario} index={idx} />
  ) : (
    <Screen back fallback="/practice" title={t('practice.title')}>
      <Empty icon="clipboard-outline" title={t('practice.notFoundTitle')} detail={t('practice.notFoundDetail')} />
    </Screen>
  );
}

function Question({ scenario, index }: { scenario: (typeof scenarios)[number]; index: number }) {
  const { state, saveAttempt } = useProgress();
  const { t, locale, categoryShort, scenarioTitle, scenarioPrompt, scenarioDifficulty } = useI18n();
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
      setError(t('practice.selectFirstError'));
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
      setError(t('practice.saveAttemptError'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen
      back
      fallback="/practice"
      eyebrow={t('practice.eyebrow', {
        idx: index + 1,
        total: scenarios.length,
        difficulty: scenarioDifficulty(scenario.difficulty).toUpperCase(),
      })}
      title={scenarioTitle(scenario.id)}
      detail={scenarioPrompt(scenario.id)}
    >
      <Card style={{ padding: 0, overflow: 'hidden' }}>
        <View style={{ paddingHorizontal: 15, paddingTop: 12, paddingBottom: 6 }}>
          <Txt kind="caption" color={c.muted} style={{ textTransform: 'uppercase', letterSpacing: 0.6 }}>
            {t('practice.configHeading')}
          </Txt>
        </View>
        {categories.map((key) => (
          <View
            key={key}
            style={[
              styles.spread,
              {
                paddingHorizontal: 15,
                paddingVertical: 10,
                borderTopWidth: 1,
                borderTopColor: c.line,
              },
            ]}
          >
            <Txt kind="small" color={c.muted}>
              {categoryShort(key)}
            </Txt>
            <Txt kind="mono" color={c.ink}>
              {getPart(scenario.selection[key])?.name ?? ''}
            </Txt>
          </View>
        ))}
        {optionalCategories.filter((key) => scenario.selection[key]).map((key) => (
          <View
            key={key}
            style={[
              styles.spread,
              { paddingHorizontal: 15, paddingVertical: 10, borderTopWidth: 1, borderTopColor: c.line },
            ]}
          >
            <Txt kind="small" color={c.muted}>
              {categoryShort(key)}
            </Txt>
            <Txt kind="mono" color={c.ink}>
              {getCatalogPart(scenario.selection[key])?.name ?? ''}
            </Txt>
          </View>
        ))}
      </Card>

      <View style={styles.stack}>
        <Heading title={t('practice.chooseHeading')} />
        {scenario.choices.map((partId) => {
          const part = getCatalogPart(partId);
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
            label={t('practice.submitBtn')}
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
              <Chip tone={feedback ? 'success' : 'error'}>
                {feedback ? t('practice.correct') : t('practice.wrong')}
              </Chip>
              <Txt kind="mono" color={c.ink}>
                {t('practice.firstAttemptMeta', {
                  status: first?.correct ? t('practice.correct') : t('practice.wrong'),
                  correct: score.correct,
                  total: score.total,
                })}
              </Txt>
            </View>
            <Txt kind="button" style={{ color: c.ink }}>
              {t('practice.whyHeading')}
            </Txt>
            <Txt kind="small" style={{ color: c.ink, lineHeight: 20 }}>
              {localExplanation(conflict, scenario.selection, 'explain', locale)}
            </Txt>
          </Card>

          <Tutor selection={scenario.selection} conflict={conflict} />

          <Button
            label={t('practice.retryBtn')}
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
