import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useProgress } from '../../src/data/progress';
import { assemblyLesson } from '../../src/domain/assembly';
import { canAssemble, conflictMessage, evaluate, resumeStep, stepById, steps, unmet } from '../../src/domain/learning';
import type { StepId } from '../../src/domain/learning';
import { useI18n } from '../../src/ui/i18n';
import { WorkshopScene } from '../../src/ui/LabViewport';
import { WorkshopStep } from '../../src/ui/WorkshopStep';
import { ActionRow, Button, Card, Chip, Empty, Heading, Screen, Txt, styles, useColors } from '../../src/ui/kit';

export default function Assembly() {
  const { id, step } = useLocalSearchParams<{ id: string; step?: string }>();
  const router = useRouter();
  const { state, saveBuild } = useProgress();
  const { t, stepTitle, locale } = useI18n();
  const build = state.builds.find((item) => item.id === id);
  const [selected, setSelected] = useState<StepId | undefined>(() => {
    const requested = stepById(step)?.id;
    if (requested && !build?.completed.includes(requested)) return requested;
    return resumeStep(build?.completed ?? [])?.id;
  });
  const [working, setWorking] = useState(false);
  const c = useColors();

  if (!build || !canAssemble(build.selection)) {
    const conflicts = build ? evaluate(build.selection).filter((check) => check.status === 'conflict') : [];
    return (
      <Screen back fallback="/builds" title={t('assembly.title')}>
        <Empty
          icon="wrench-outline"
          title={t('assembly.needCheckTitle')}
          detail={t('assembly.needCheckDetail')}
          action={
            <Button
              label={build ? t('assembly.fixBuild') : t('assembly.openList')}
              onPress={() =>
                build
                  ? router.replace({ pathname: '/build/[id]', params: { id: build.id } })
                  : router.replace('/builds')
              }
            />
          }
        />
        {conflicts.map((conflict) => (
          <Card key={conflict.ruleId}>
            <Chip tone="error">{conflict.ruleId}</Chip>
            <Txt>{conflictMessage(conflict, locale)}</Txt>
          </Card>
        ))}
      </Screen>
    );
  }

  const visible = stepById(selected);
  const missing = visible ? unmet(visible, build.completed) : [];
  const count = build.completed.length;
  const placed = build.completed.map((stepId) => assemblyLesson(stepId, build.selection));
  const next = resumeStep(build.completed);
  const activeStepNumber = visible ? steps.findIndex((s) => s.id === visible.id) + 1 : steps.length;

  return (
    <Screen
      back
      fallback="/builds"
      eyebrow={t('assembly.eyebrow', { step: activeStepNumber, total: steps.length, name: build.name.toUpperCase() })}
      title={visible ? stepTitle(visible.id) : t('assembly.doneTitle')}
    >
      {/* 7-Segment Horizontal Step Bar + Summary */}
      <Card style={{ gap: 10 }}>
        <View style={styles.spread}>
          <Chip tone="success">{t('assembly.compatChip', { n: evaluate(build.selection).length })}</Chip>
          <Txt kind="mono" color={c.primary}>
            {t('assembly.stepsDone', { done: count, total: steps.length })}
          </Txt>
        </View>
        <View
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: steps.length, now: count }}
          style={{ flexDirection: 'row', gap: 5 }}
        >
          {steps.map((item) => {
            const done = build.completed.includes(item.id);
            const current = visible?.id === item.id;
            return (
              <View
                key={item.id}
                style={{
                  flex: 1,
                  height: 7,
                  borderRadius: 999,
                  backgroundColor: done ? c.primary : current ? c.accent : c.soft,
                }}
              />
            );
          })}
        </View>
      </Card>

      {visible ? (
        missing.length ? (
          <Card>
            <Chip tone="warn">{t('assembly.lockedChip')}</Chip>
            <Txt kind="heading">{stepTitle(visible.id)}</Txt>
            <Txt>
              {t('assembly.completeFirst', { missing: missing.map((stepId) => stepTitle(stepId)).join(', ') })}
            </Txt>
            <Button variant="secondary" label={t('assembly.openPrereq')} onPress={() => setSelected(missing[0])} />
          </Card>
        ) : (
          <WorkshopStep
            key={visible.id}
            build={build}
            step={visible.id}
            save={saveBuild}
            onWorking={setWorking}
            next={() => setSelected(next?.id)}
            hasNext={Boolean(next)}
          />
        )
      ) : (
        <Card style={styles.group}>
          <Heading title={t('assembly.allDoneHeading')} action={<Chip tone="success">{t('assembly.allDoneChip')}</Chip>} />
          <WorkshopScene focus="case" placed={placed} choices={[]} selection={build.selection} onTarget={() => {}} />
          <Txt kind="muted">{t('assembly.rotateHint')}</Txt>
          <Button
            label={t('assembly.open22Btn')}
            icon="cube-unfolded"
            variant="secondary"
            fullWidth
            onPress={() => router.push('/pc3d')}
          />
        </Card>
      )}

      <View style={styles.stack}>
        <Heading title={t('assembly.stepsHeading')} />
        {steps.map((item, i) => {
          const finished = build.completed.includes(item.id);
          const blockers = unmet(item, build.completed);
          return (
            <ActionRow
              key={item.id}
              title={`${i + 1}. ${stepTitle(item.id)}`}
              icon={finished ? 'check-circle-outline' : blockers.length ? 'lock-outline' : 'wrench-outline'}
              detail={
                finished
                  ? t('assembly.installed')
                  : blockers.length
                    ? t('assembly.afterSteps', { blockers: blockers.join(', ') })
                    : t('assembly.available')
              }
              trailing={visible?.id === item.id ? <Chip tone="primary">{t('assembly.viewing')}</Chip> : undefined}
              onPress={() => {
                if (!working) setSelected(item.id);
              }}
            />
          );
        })}
      </View>

      <Button
        label={t('assembly.viewBuildBtn')}
        variant="secondary"
        fullWidth
        icon="layers-outline"
        onPress={() => router.replace({ pathname: '/build/[id]', params: { id: build.id } })}
      />
    </Screen>
  );
}
