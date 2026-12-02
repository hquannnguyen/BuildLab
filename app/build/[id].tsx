import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useProgress } from '../../src/data/progress';
import {
  buildPresets,
  categories,
  categoryInfo,
  faultyMemory,
  getPart,
  selectionKey,
} from '../../src/domain/catalog';
import type { Category, Part, Selection } from '../../src/domain/catalog';
import {
  canAssemble,
  categoryParts,
  evaluate,
  evaluatePowerAdvisory,
  formatBuildName,
  resumeStep,
  ruleLabels,
  updateBuild,
} from '../../src/domain/learning';
import type { Build } from '../../src/domain/learning';
import { Part3DViewer } from '../../src/ui/Part3DViewer';
import {
  ActionRow,
  Button,
  Card,
  Chip,
  Empty,
  ErrorText,
  Glyph,
  Heading,
  IconButton,
  PartTile,
  Screen,
  Txt,
  styles,
  useColors,
} from '../../src/ui/kit';
import { Sheet } from '../../src/ui/Sheet';
import { BuildAiAdvisor, ConflictCard } from '../../src/ui/Tutor';

export default function BuildRoute() {
  const params = useLocalSearchParams<{ id: string; example?: string }>();
  const { state } = useProgress();
  const build = params.id === 'new' ? undefined : state.builds.find((item) => item.id === params.id);
  if (!build && params.id !== 'new') {
    return (
      <Screen back fallback="/builds" title="Cấu hình">
        <Empty
          title="Không tìm thấy cấu hình"
          detail="Mở danh sách để chọn hoặc tạo cấu hình."
          icon="layers-outline"
        />
      </Screen>
    );
  }
  return (
    <BuildEditor
      key={`${params.id}:${params.example ?? ''}`}
      build={build}
      example={params.example === 'memory'}
    />
  );
}

function BuildEditor({ build, example }: { build?: Build; example: boolean }) {
  const [name, setName] = useState(build?.name ?? (example ? 'Cấu hình học DDR4' : ''));
  const [selection, setSelection] = useState<Selection>(
    build?.selection ?? (example ? { ...faultyMemory } : {}),
  );
  const [picker, setPicker] = useState<Category | null>(null);
  const [preview3D, setPreview3D] = useState<Part | null>(null);
  const [confirm, setConfirm] = useState<'save' | 'assembly' | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [nameError, setNameError] = useState(false);
  const [saved, setSaved] = useState(false);
  const nameInput = useRef<TextInput>(null);
  const { saveBuild } = useProgress();
  const router = useRouter();
  const c = useColors();
  const results = evaluate(selection);
  const powerAdvisory = evaluatePowerAdvisory(selection);
  const ready = canAssemble(selection);
  const picked = categories.filter((key) => selection[key]).length;
  const changed = build && selectionKey(build.selection) !== selectionKey(selection);

  function choose(category: Category, id: string) {
    setSelection((current) => ({ ...current, [category]: id }));
    setSaved(false);
    setError('');
    setPicker(null);
  }

  function applyPreset(presetId: string) {
    const preset = buildPresets.find((item) => item.id === presetId);
    if (!preset) return;
    setSelection({ ...preset.selection });
    if (!name.trim() || buildPresets.some((p) => p.label === name.trim())) {
      setName(preset.label);
    }
    setNameError(false);
    setSaved(false);
    setError('');
  }

  async function save(target: 'save' | 'assembly', acknowledged = false) {
    const clean = formatBuildName(name);
    if (!clean) {
      setNameError(true);
      setError('Nhập tên cấu hình trước khi lưu.');
      nameInput.current?.focus();
      return;
    }
    if (busy || (target === 'assembly' && !ready)) return;
    if (!acknowledged && changed && build.completed.length) {
      setConfirm(target);
      return;
    }
    setBusy(true);
    setError('');
    setConfirm(null);
    try {
      const next = build
        ? updateBuild(build, clean, selection)
        : {
            id: `b-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
            name: clean,
            selection,
            completed: [],
            updatedAt: Date.now(),
          };
      await saveBuild(next);
      if (target === 'assembly') {
        if (!build) {
          router.replace({
            pathname: '/assembly/[id]',
            params: { id: next.id, step: resumeStep(next.completed)?.id ?? '' },
          });
        } else {
          router.push({
            pathname: '/assembly/[id]',
            params: { id: next.id, step: resumeStep(next.completed)?.id ?? '' },
          });
        }
      } else if (!build) {
        router.replace({ pathname: '/build/[id]', params: { id: next.id, saved: '1' } });
      } else {
        setSaved(true);
      }
    } catch {
      setError('Chưa lưu được cấu hình. Lựa chọn vẫn còn, hãy thử lại.');
    } finally {
      setBusy(false);
    }
  }

  const { saved: savedParam } = useLocalSearchParams<{ saved?: string }>();
  return (
    <Screen
      back
      fallback="/builds"
      title={build ? 'Tóm tắt cấu hình' : 'Tạo cấu hình'}
      detail="Chọn linh kiện hoặc nạp nhanh cấu hình mẫu để kiểm tra tương thích, xem 3D và hỏi AI."
    >
      <Card style={styles.group}>
        <View style={styles.spread}>
          <Txt kind="heading">Thông tin cấu hình</Txt>
          <Chip tone={picked === 5 ? 'green' : 'neutral'}>{picked}/5 linh kiện</Chip>
        </View>
        <View style={{ gap: 6 }}>
          <Txt kind="button">Tên cấu hình</Txt>
          <TextInput
            ref={nameInput}
            value={name}
            accessibilityLabel="Tên cấu hình"
            onChangeText={(value) => {
              setName(value);
              setSaved(false);
              if (value.trim()) {
                setNameError(false);
                setError('');
              }
            }}
            placeholder="Ví dụ: PC học tập"
            placeholderTextColor={c.muted}
            maxLength={64}
            style={{
              minHeight: 51,
              paddingHorizontal: 12,
              color: c.ink,
              fontSize: 16,
              backgroundColor: c.bg,
              borderColor: nameError ? c.error : c.line,
              borderWidth: 1,
              borderRadius: 10,
            }}
          />
          {nameError && <ErrorText>Tên cần ít nhất một ký tự.</ErrorText>}
        </View>

        {!build && (
          <View style={{ gap: 8 }}>
            <Txt kind="small">Nạp nhanh cấu hình mẫu (đạt chuẩn hoặc thử lỗi):</Txt>
            <View style={styles.wrap}>
              {buildPresets.map((preset) => (
                <Pressable
                  key={preset.id}
                  accessibilityRole="button"
                  onPress={() => applyPreset(preset.id)}
                  style={({ pressed }) => ({
                    paddingHorizontal: 10,
                    paddingVertical: 8,
                    borderRadius: 10,
                    borderWidth: 1,
                    borderColor: preset.tone === 'ok' ? c.primary : c.warn,
                    backgroundColor: preset.tone === 'ok' ? c.soft : c.warnBg,
                    opacity: pressed ? 0.72 : 1,
                  })}
                >
                  <Txt
                    kind="small"
                    color={preset.tone === 'ok' ? c.primary : c.warn}
                    style={{ fontWeight: '700' }}
                  >
                    {preset.label}
                  </Txt>
                </Pressable>
              ))}
            </View>
          </View>
        )}
      </Card>

      <View style={styles.stack}>
        <Heading title="Linh kiện đã chọn" />
        {categories.map((category) => {
          const part = getPart(selection[category]);
          return (
            <View key={category} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={styles.flex}>
                <ActionRow
                  icon={categoryInfo[category].icon}
                  title={categoryInfo[category].label}
                  detail={part?.name ?? 'Chưa chọn linh kiện'}
                  onPress={() => setPicker(category)}
                  trailing={<Glyph name={part ? 'swap-horizontal' : 'plus'} color={c.primary} />}
                />
              </View>
              {part && (
                <IconButton
                  icon="cube-outline"
                  label={`Xem mô hình 3D của ${part.name}`}
                  onPress={() => setPreview3D(part)}
                />
              )}
            </View>
          );
        })}
      </View>

      <View style={styles.stack}>
        <Heading title="Kiểm tra tương thích" />
        <Card>
          {results.map((result) => (
            <View key={result.ruleId} style={styles.spread}>
              <Txt kind="button" style={styles.flex}>
                {ruleLabels[result.ruleId]}
              </Txt>
              <Chip
                tone={
                  result.status === 'pass'
                    ? 'green'
                    : result.status === 'conflict'
                      ? 'error'
                      : 'neutral'
                }
              >
                {result.status === 'pass'
                  ? 'Đạt'
                  : result.status === 'conflict'
                    ? 'Xung đột'
                    : 'Chưa đủ dữ liệu'}
              </Chip>
            </View>
          ))}
          {powerAdvisory && (
            <View style={[styles.spread, { borderTopWidth: 1, borderColor: c.line, paddingTop: 8 }]}>
              <Txt kind="button" style={styles.flex}>
                Khuyến nghị công suất PSU
              </Txt>
              <Chip tone={powerAdvisory.status === 'ok' ? 'green' : 'warn'}>
                {powerAdvisory.status === 'ok' ? 'Phù hợp' : 'Sát tải'}
              </Chip>
            </View>
          )}
        </Card>

        {powerAdvisory?.status === 'warn' && (
          <Card style={{ backgroundColor: c.warnBg, borderColor: c.warn }}>
            <View style={styles.row}>
              <Glyph name="flash-alert-outline" color={c.warn} size={20} />
              <Txt kind="button" color={c.warn}>
                Cảnh báo công suất bộ nguồn
              </Txt>
            </View>
            <Txt>{powerAdvisory.message}</Txt>
          </Card>
        )}

        {results.map(
          (result) =>
            result.status === 'conflict' && (
              <ConflictCard
                key={result.ruleId}
                conflict={result}
                selection={selection}
                onReplace={(id) => choose(result.part.category, id)}
                onReplaceBoard={(id) => choose('board', id)}
              />
            ),
        )}

        <BuildAiAdvisor selection={selection} />
      </View>

      <View style={styles.stack}>
        {error && <ErrorText>{error}</ErrorText>}
        {(saved || (savedParam === '1' && build && name === build.name && !changed)) && (
          <Txt color={c.primary}>Cấu hình đã được lưu.</Txt>
        )}
        <Button
          label="Lưu cấu hình"
          icon="content-save-outline"
          busy={busy}
          onPress={() => {
            void save('save');
          }}
        />
        <Button
          label="Bắt đầu lắp ráp 3D"
          icon="cube-outline"
          secondary
          disabled={!ready || busy}
          onPress={() => {
            void save('assembly');
          }}
        />
        {!ready && <Txt kind="small">Chọn đủ năm linh kiện và xử lý tất cả lỗi để mở lắp ráp.</Txt>}
      </View>

      {picker && (
        <Sheet
          title={`Chọn ${categoryInfo[picker].label.toLocaleLowerCase('vi')}`}
          close={() => setPicker(null)}
        >
          {categoryParts(picker).map((part) => (
            <PartTile
              key={part.id}
              part={part}
              selected={selection[picker] === part.id}
              onPress={() => choose(picker, part.id)}
            />
          ))}
        </Sheet>
      )}

      {preview3D && (
        <Sheet title={`Mô hình 3D: ${preview3D.name}`} close={() => setPreview3D(null)}>
          <Part3DViewer part={preview3D} />
          <Txt>{preview3D.summary}</Txt>
        </Sheet>
      )}

      {confirm && (
        <Sheet title="Thay linh kiện đã lắp?" close={() => setConfirm(null)}>
          <Txt>Thay đổi cấu hình sẽ đặt lại tiến độ lắp của cấu hình này.</Txt>
          <View style={styles.wrap}>
            <Button label="Xem lại" secondary onPress={() => setConfirm(null)} />
            <Button
              label="Lưu và đặt lại tiến độ"
              onPress={() => {
                void save(confirm, true);
              }}
            />
          </View>
        </Sheet>
      )}
    </Screen>
  );
}
