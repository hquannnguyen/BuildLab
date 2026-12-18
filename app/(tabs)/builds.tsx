import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useProgress } from '../../src/data/progress';
import { categories } from '../../src/domain/catalog';
import { canAssemble, resumeStep, steps } from '../../src/domain/learning';
import type { Build } from '../../src/domain/learning';
import { useI18n } from '../../src/ui/i18n';
import {
  Button,
  Card,
  Chip,
  Empty,
  ErrorText,
  IconButton,
  ProgressBar,
  Screen,
  Txt,
  styles,
  useColors,
} from '../../src/ui/kit';
import { Sheet } from '../../src/ui/Sheet';

export default function Builds() {
  const { state, removeBuild, setActive } = useProgress();
  const { t } = useI18n();
  const router = useRouter();
  const [remove, setRemove] = useState<Build | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const c = useColors();

  const newBuild = () => router.push({ pathname: '/build/[id]', params: { id: 'new' } });

  async function open(build: Build, resume: boolean) {
    setError('');
    try {
      await setActive(build.id);
      if (resume) {
        router.push({
          pathname: '/assembly/[id]',
          params: { id: build.id, step: resumeStep(build.completed)?.id ?? '' },
        });
      } else {
        router.push({ pathname: '/build/[id]', params: { id: build.id } });
      }
    } catch {
      setError(t('builds.openError'));
    }
  }

  async function forget() {
    if (!remove || busy) return;
    setBusy(true);
    setError('');
    try {
      await removeBuild(remove.id);
      setRemove(null);
    } catch {
      setError(t('builds.deleteError'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen
      title={t('builds.title')}
      detail={t('builds.detail')}
      action={<IconButton icon="plus" label={t('home.createBuild')} onPress={newBuild} />}
    >
      {error ? <ErrorText>{error}</ErrorText> : null}
      {!state.builds.length ? (
        <Empty
          title={t('builds.emptyTitle')}
          detail={t('builds.emptyDetail')}
          icon="layers-outline"
          action={<Button label={t('home.createBuild')} icon="plus" onPress={newBuild} />}
        />
      ) : (
        <View style={styles.stack}>
          {state.builds.map((build) => {
            const compatible = canAssemble(build.selection);
            const pickedCount = categories.filter((key) => build.selection[key]).length;
            return (
              <Card key={build.id} style={{ gap: 12 }}>
                <View style={styles.spread}>
                  <View style={styles.flex}>
                    <Txt kind="heading">{build.name}</Txt>
                    <Txt kind="mono" color={c.muted}>
                      {t('builds.partsSteps', {
                        picked: pickedCount,
                        done: build.completed.length,
                        total: steps.length,
                      })}
                    </Txt>
                  </View>
                  <IconButton
                    icon="trash-can-outline"
                    label={`${t('builds.confirmDelete')} ${build.name}`}
                    onPress={() => setRemove(build)}
                  />
                </View>

                <ProgressBar value={build.completed.length} max={steps.length} />

                <View style={styles.wrap}>
                  <Chip tone={compatible ? 'success' : 'warn'}>
                    {compatible ? t('home.readyToBuild') : t('home.needsCheck')}
                  </Chip>
                  {state.activeId === build.id && <Chip tone="primary">{t('builds.activeChip')}</Chip>}
                </View>

                <View style={styles.wrap}>
                  <Button
                    label={t('builds.openBuild')}
                    variant="secondary"
                    icon="wrench-outline"
                    onPress={() => {
                      void open(build, false);
                    }}
                  />
                  {compatible && (
                    <Button
                      label={t('builds.continueAssembly')}
                      icon="arrow-right"
                      onPress={() => {
                        void open(build, true);
                      }}
                    />
                  )}
                </View>
              </Card>
            );
          })}
        </View>
      )}

      {remove && (
        <Sheet title={t('builds.deleteTitle')} close={() => !busy && setRemove(null)}>
          <Txt>{t('builds.deleteBody', { name: remove.name })}</Txt>
          {error ? <ErrorText>{error}</ErrorText> : null}
          <View style={styles.wrap}>
            <Button label={t('builds.keepBuild')} variant="secondary" onPress={() => setRemove(null)} />
            <Button
              label={t('builds.confirmDelete')}
              variant="danger"
              busy={busy}
              onPress={() => {
                void forget();
              }}
            />
          </View>
        </Sheet>
      )}
    </Screen>
  );
}
