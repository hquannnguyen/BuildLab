import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useProgress } from '../../src/data/progress';
import { canAssemble, resumeStep, steps } from '../../src/domain/learning';
import type { Build } from '../../src/domain/learning';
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
      setError('Không mở được cấu hình. Thử lại.');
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
      setError('Chưa xóa được cấu hình. Thử lại.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen
      title="Cấu hình đã lưu"
      detail="Mở để chỉnh hoặc tiếp tục từ bước đang làm."
      action={<IconButton icon="plus" label="Tạo cấu hình" onPress={newBuild} />}
    >
      {error ? <ErrorText>{error}</ErrorText> : null}
      {!state.builds.length ? (
        <Empty
          title="Chưa có cấu hình nào"
          detail="Chọn 5 linh kiện, đặt tên và lưu để kiểm tra tương thích và khôi phục khi mở lại."
          icon="layers-outline"
          action={<Button label="Tạo cấu hình" icon="plus" onPress={newBuild} />}
        />
      ) : (
        <View style={styles.stack}>
          {state.builds.map((build) => {
            const compatible = canAssemble(build.selection);
            const pickedCount = Object.keys(build.selection).length;
            return (
              <Card key={build.id} style={{ gap: 12 }}>
                <View style={styles.spread}>
                  <View style={styles.flex}>
                    <Txt kind="heading">{build.name}</Txt>
                    <Txt kind="mono" color={c.muted}>
                      {`${pickedCount}/5 linh kiện · Bước ${build.completed.length}/${steps.length}`}
                    </Txt>
                  </View>
                  <IconButton
                    icon="trash-can-outline"
                    label={`Xóa ${build.name}`}
                    onPress={() => setRemove(build)}
                  />
                </View>

                <ProgressBar value={build.completed.length} max={steps.length} />

                <View style={styles.wrap}>
                  <Chip tone={compatible ? 'success' : 'warn'}>
                    {compatible ? 'Sẵn sàng lắp' : 'Cần kiểm tra'}
                  </Chip>
                  {state.activeId === build.id && <Chip tone="primary">Đang làm</Chip>}
                </View>

                <View style={styles.wrap}>
                  <Button
                    label="Mở cấu hình"
                    variant="secondary"
                    icon="wrench-outline"
                    onPress={() => {
                      void open(build, false);
                    }}
                  />
                  {compatible && (
                    <Button
                      label="Tiếp tục lắp ráp"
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
        <Sheet title="Xóa cấu hình?" close={() => !busy && setRemove(null)}>
          <Txt>{`“${remove.name}” và các bước đã lưu của cấu hình này sẽ bị xóa.`}</Txt>
          {error ? <ErrorText>{error}</ErrorText> : null}
          <View style={styles.wrap}>
            <Button label="Giữ cấu hình" variant="secondary" onPress={() => setRemove(null)} />
            <Button
              label="Xóa cấu hình"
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
