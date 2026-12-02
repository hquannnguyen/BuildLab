import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useProgress } from '../../src/data/progress';
import { canAssemble, resumeStep, steps } from '../../src/domain/learning';
import type { Build } from '../../src/domain/learning';
import { Button, Card, Chip, Empty, ErrorText, Glyph, IconButton, Screen, Txt, styles, useColors } from '../../src/ui/kit';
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
      if (resume) router.push({ pathname: '/assembly/[id]', params: { id: build.id, step: resumeStep(build.completed)?.id ?? '' } });
      else router.push({ pathname: '/build/[id]', params: { id: build.id } });
    } catch { setError('Không mở được cấu hình. Thử lại.'); }
  }
  async function forget() {
    if (!remove || busy) return;
    setBusy(true);
    setError('');
    try { await removeBuild(remove.id); setRemove(null); }
    catch { setError('Chưa xóa được cấu hình. Thử lại.'); }
    finally { setBusy(false); }
  }
  return <Screen title="Cấu hình đã lưu" detail="Chỉnh sửa một cấu hình hoặc tiếp tục từ bước đang làm."
    action={<IconButton icon="plus" label="Tạo cấu hình" onPress={newBuild} />}>
    {error && <ErrorText>{error}</ErrorText>}
    {!state.builds.length
      ? <Empty title="Chưa có cấu hình" detail="Chọn linh kiện và đặt tên để lưu cấu hình đầu tiên." icon="layers-outline"
          action={<Button label="Tạo cấu hình" icon="plus" onPress={newBuild} />} />
      : <View style={styles.stack}>{state.builds.map((build) => {
          const compatible = canAssemble(build.selection);
          return <Card key={build.id}>
            <View style={styles.spread}><View style={styles.flex}><Txt kind="heading">{build.name}</Txt><Txt kind="small">
              {Object.keys(build.selection).length}/5 linh kiện · {build.completed.length}/{steps.length} bước
            </Txt></View><IconButton icon="trash-can-outline" label={`Xóa ${build.name}`} onPress={() => setRemove(build)} /></View>
            <View style={styles.wrap}><Chip tone={compatible ? 'green' : 'warn'}>{compatible ? 'Sẵn sàng lắp' : 'Cần kiểm tra'}</Chip>
              {state.activeId === build.id && <Chip>Đang làm</Chip>}</View>
            <View style={styles.wrap}><Button label="Mở cấu hình" secondary icon="wrench-outline" onPress={() => { void open(build, false); }} />
              {compatible && <Button label="Tiếp tục lắp ráp" icon="arrow-right" onPress={() => { void open(build, true); }} />}</View>
          </Card>;
        })}</View>}
    {remove && <Sheet title="Xóa cấu hình?" close={() => !busy && setRemove(null)}>
      <Txt>“{remove.name}” và các bước đã lưu của cấu hình này sẽ bị xóa.</Txt>
      {error && <ErrorText>{error}</ErrorText>}
      <View style={styles.wrap}><Button label="Giữ cấu hình" secondary onPress={() => setRemove(null)} />
        <Button label="Xóa cấu hình" busy={busy} onPress={() => { void forget(); }} /></View>
    </Sheet>}
  </Screen>;
}
