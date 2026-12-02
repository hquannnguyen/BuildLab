import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useProgress } from '../../src/data/progress';
import { assemblyLesson } from '../../src/domain/assembly';
import { canAssemble, evaluate, resumeStep, stepById, steps, unmet } from '../../src/domain/learning';
import type { StepId } from '../../src/domain/learning';
import { WorkshopScene } from '../../src/ui/LabViewport';
import { WorkshopStep } from '../../src/ui/WorkshopStep';
import { ActionRow, Button, Card, Chip, Empty, Heading, Screen, Txt, styles, useColors } from '../../src/ui/kit';

export default function Assembly() {
  const { id, step } = useLocalSearchParams<{ id: string; step?: string }>();
  const router = useRouter();
  const { state, saveBuild } = useProgress();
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
    return <Screen back fallback="/builds" title="Thực hành lắp ráp 3D">
      <Empty icon="wrench-outline" title="Cần kiểm tra tương thích trước"
        detail="Chọn đủ năm linh kiện và xử lý lỗi socket, RAM hoặc lưu trữ trước khi mở mô phỏng."
        action={<Button label={build ? 'Sửa cấu hình' : 'Mở danh sách'} onPress={() => build
          ? router.replace({ pathname: '/build/[id]', params: { id: build.id } }) : router.replace('/builds')} />} />
      {conflicts.map((conflict) => <Card key={conflict.ruleId}><Chip tone="error">{conflict.ruleId}</Chip><Txt>{conflict.message}</Txt></Card>)}
    </Screen>;
  }
  const visible = stepById(selected);
  const missing = visible ? unmet(visible, build.completed) : [];
  const count = build.completed.length;
  const placed = build.completed.map((stepId) => assemblyLesson(stepId, build.selection));
  const next = resumeStep(build.completed);
  return <Screen back fallback="/builds" title="Thực hành lắp ráp 3D" detail={build.name}>
    <Card>
      <View style={styles.spread}><Chip tone="green">Tương thích 3/3</Chip><Txt kind="button">{count}/{steps.length} bước</Txt></View>
      <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: steps.length, now: count }}
        style={{ height: 8, backgroundColor: c.soft, borderRadius: 5, overflow: 'hidden' }}>
        <View style={{ height: '100%', width: `${count * 100 / steps.length}%`, backgroundColor: c.primary }} />
      </View>
    </Card>

    {visible ? missing.length ? <Card>
      <Chip tone="warn">Đang khóa</Chip>
      <Txt kind="heading">{visible.title}</Txt>
      <Txt>Hoàn thành trước {missing.map((id) => stepById(id)?.title).join(', ')}.</Txt>
      <Button secondary label="Mở bước tiên quyết" onPress={() => setSelected(missing[0])} />
    </Card> : <WorkshopStep key={visible.id} build={build} step={visible.id} save={saveBuild}
      onWorking={setWorking} next={() => setSelected(next?.id)}
      hasNext={Boolean(next)} /> : <Card style={styles.group}>
      <Heading title="Máy đã lắp xong" action={<Chip tone="green">Hoàn tất</Chip>} />
      <WorkshopScene focus="case" placed={placed} choices={[]} selection={build.selection} onTarget={() => {}} />
      <Txt kind="muted">Xoay mô hình để xem các linh kiện đã lắp.</Txt>
      <Button label="Mở mô hình PC 3D chi tiết & dây (22 cụm)" icon="cube-unfolded" secondary
        onPress={() => router.push('/pc3d')} />
    </Card>}

    <View style={styles.stack}>
      <Heading title="Các bước lắp ráp" />
      {steps.map((item, i) => {
        const finished = build.completed.includes(item.id);
        const blockers = unmet(item, build.completed);
        return <ActionRow key={item.id} title={`${i + 1}. ${item.title}`}
          icon={finished ? 'check-circle-outline' : blockers.length ? 'lock-outline' : 'wrench-outline'}
          detail={finished ? 'Đã lắp' : blockers.length ? `Sau ${blockers.join(', ')}` : 'Có thể bắt đầu'}
          trailing={visible?.id === item.id ? <Chip tone="green">Đang xem</Chip> : undefined}
          onPress={() => { if (!working) setSelected(item.id); }} />;
      })}
    </View>
    <Button label="Xem cấu hình" secondary icon="layers-outline"
      onPress={() => router.replace({ pathname: '/build/[id]', params: { id: build.id } })} />
  </Screen>;
}
