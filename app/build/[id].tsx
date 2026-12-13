import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useProgress } from '../../src/data/progress';
import {
  buildPresets,
  catalogSpecs,
  categories,
  categoryInfo,
  faultyMemory,
  getPart,
  selectionKey,
} from '../../src/domain/catalog';
import type { Category, Part, RuleId, Selection } from '../../src/domain/catalog';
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
import type { Build, Check } from '../../src/domain/learning';
import { Part3DViewer } from '../../src/ui/Part3DViewer';
import {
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

function ruleComparisonText(check: Check, selection: Selection): string {
  const board = getPart(selection.board);
  const cpu = getPart(selection.cpu);
  const memory = getPart(selection.memory);
  const storage = getPart(selection.storage);

  if (check.status === 'conflict') {
    const accepted = check.accepted.join('/');
    return `${check.observed} ≠ ${accepted}`;
  }
  if (check.status === 'pending') return 'Chưa đủ';
  if (check.ruleId === 'C01' && cpu?.category === 'cpu' && board?.category === 'board') {
    return `${cpu.socket} = ${board.socket}`;
  }
  if (check.ruleId === 'C02' && memory?.category === 'memory' && board?.category === 'board') {
    return `${memory.memoryType} ∈ ${board.memory.join('/')}`;
  }
  if (check.ruleId === 'C03' && storage?.category === 'storage' && board?.category === 'board') {
    return `${storage.storageInterface} ∈ ${board.interfaces.join('/')}`;
  }
  return 'Đạt';
}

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
  const conflictCount = results.filter((r) => r.status === 'conflict').length;
  const passCount = results.filter((r) => r.status === 'pass').length + (powerAdvisory?.status === 'ok' ? 1 : 0);
  const totalCheckCount = powerAdvisory ? 4 : 3;

  const conflictCategories = new Set<Category>();
  for (const r of results) {
    if (r.status === 'conflict') conflictCategories.add(r.part.category);
  }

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
  const summaryBg = conflictCount > 0 ? c.errorBg : ready ? c.successSoft : c.surface;
  const summaryBorder = conflictCount > 0 ? c.error : ready ? c.success : c.line;
  const psuPart = getPart(selection.psu);
  const cpuPart = getPart(selection.cpu);

  return (
    <Screen
      back
      fallback="/builds"
      eyebrow="CẤU HÌNH"
      title={name.trim() || (build ? 'Tóm tắt cấu hình' : 'Tạo cấu hình')}
      action={
        <IconButton
          icon="content-save-outline"
          label="Lưu nhanh cấu hình"
          onPress={() => {
            void save('save');
          }}
        />
      }
    >
      {/* Name & Presets */}
      <View style={styles.stack}>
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
              minHeight: 48,
              paddingHorizontal: 14,
              color: c.ink,
              fontSize: 15,
              backgroundColor: c.surface,
              borderColor: nameError ? c.error : c.line,
              borderWidth: 1,
              borderRadius: 12,
            }}
          />
          <Txt kind="caption" color={c.muted}>
            1–64 ký tự, đặt tên để lưu và khôi phục sau khi mở lại app.
          </Txt>
          {nameError && <ErrorText>Tên cần ít nhất một ký tự.</ErrorText>}
        </View>

        {!build && (
          <View style={{ gap: 8 }}>
            <Txt kind="small" color={c.muted}>
              Nạp nhanh cấu hình mẫu
            </Txt>
            <View style={styles.wrap}>
              {buildPresets.map((preset) => {
                const isOk = preset.tone === 'ok';
                return (
                  <Pressable
                    key={preset.id}
                    accessibilityRole="button"
                    onPress={() => applyPreset(preset.id)}
                    style={({ pressed }) => ({
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                      borderRadius: 999,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 5,
                      backgroundColor: isOk ? c.primarySoft : c.errorBg,
                      opacity: pressed ? 0.72 : 1,
                    })}
                  >
                    <Glyph
                      name={isOk ? 'creation' : 'close-circle-outline'}
                      size={13}
                      color={isOk ? c.primary : c.error}
                    />
                    <Txt kind="caption" color={isOk ? c.primary : c.error} style={{ fontWeight: '600' }}>
                      {preset.label}
                    </Txt>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}
      </View>

      {/* Compatibility Summary Card */}
      <Card style={{ backgroundColor: summaryBg, borderColor: summaryBorder, gap: 12 }}>
        <View style={styles.row}>
          <Glyph
            name={conflictCount > 0 ? 'close-circle-outline' : ready ? 'check-circle-outline' : 'information-outline'}
            color={conflictCount > 0 ? c.error : ready ? c.success : c.primary}
            size={24}
          />
          <View style={styles.flex}>
            <Txt
              kind="heading"
              color={conflictCount > 0 ? c.error : ready ? c.success : c.ink}
              style={{ fontSize: 17, lineHeight: 22 }}
            >
              {conflictCount > 0
                ? `${conflictCount} xung đột cần sửa`
                : ready
                  ? 'Cấu hình tương thích hoàn toàn'
                  : 'Đang kiểm tra cấu hình'}
            </Txt>
            <Txt kind="small" color={c.ink}>
              {conflictCount > 0
                ? `${passCount}/${totalCheckCount} kiểm tra đạt · chưa thể lắp ráp`
                : ready
                  ? `${totalCheckCount}/${totalCheckCount} kiểm tra đạt · sẵn sàng lắp ráp 3D`
                  : `Đã chọn ${picked}/5 linh kiện`}
            </Txt>
          </View>
        </View>

        <View style={{ backgroundColor: c.surface, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6 }}>
          {results.map((result, idx) => {
            const isPass = result.status === 'pass';
            const isConf = result.status === 'conflict';
            return (
              <View
                key={result.ruleId}
                style={[
                  styles.spread,
                  {
                    paddingVertical: 8,
                    borderBottomWidth: idx < results.length - 1 || powerAdvisory ? 1 : 0,
                    borderBottomColor: c.line,
                  },
                ]}
              >
                <View style={styles.row}>
                  <Glyph
                    name={isConf ? 'close-circle-outline' : isPass ? 'check-circle-outline' : 'clock-outline'}
                    color={isConf ? c.error : isPass ? c.success : c.muted}
                    size={16}
                  />
                  <Txt kind="small" color={c.ink} style={{ fontWeight: '600' }}>
                    {ruleLabels[result.ruleId as RuleId]}
                  </Txt>
                </View>
                <Txt kind="mono" color={isConf ? c.error : isPass ? c.success : c.muted}>
                  {ruleComparisonText(result, selection)}
                </Txt>
              </View>
            );
          })}

          {powerAdvisory && psuPart?.category === 'psu' && cpuPart?.category === 'cpu' && (
            <View style={[styles.spread, { paddingVertical: 8 }]}>
              <View style={styles.row}>
                <Glyph
                  name={powerAdvisory.status === 'ok' ? 'check-circle-outline' : 'alert-outline'}
                  color={powerAdvisory.status === 'ok' ? c.success : c.warn}
                  size={16}
                />
                <Txt kind="small" color={c.ink} style={{ fontWeight: '600' }}>
                  Công suất PSU
                </Txt>
              </View>
              <Txt kind="mono" color={powerAdvisory.status === 'ok' ? c.success : c.warn}>
                {`${psuPart.watts}W · ${cpuPart.tdp ?? 65}W TDP`}
              </Txt>
            </View>
          )}
        </View>
      </Card>

      {powerAdvisory?.status === 'warn' && (
        <Card style={{ backgroundColor: c.warnBg, borderColor: c.warn }}>
          <View style={styles.row}>
            <Glyph name="flash-alert-outline" color={c.warn} size={20} />
            <Txt kind="button" color={c.warn}>
              Cảnh báo công suất bộ nguồn
            </Txt>
          </View>
          <Txt kind="small" style={{ color: c.ink }}>
            {powerAdvisory.message}
          </Txt>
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

      {/* 5-Slot Component List */}
      <View style={styles.stack}>
        <Heading title="Linh kiện" action={<Chip tone="info">{`${picked}/5 đã chọn`}</Chip>} />
        {categories.map((category) => {
          const part = getPart(selection[category]);
          const hasConflict = conflictCategories.has(category);
          return (
            <View key={category} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Chọn hoặc đổi ${categoryInfo[category].label}`}
                onPress={() => setPicker(category)}
                style={({ pressed }) => [
                  styles.action,
                  styles.flex,
                  {
                    backgroundColor: c.surface,
                    borderColor: hasConflict ? c.error : c.line,
                    borderWidth: hasConflict ? 1.5 : 1,
                    opacity: pressed ? 0.78 : 1,
                  },
                ]}
              >
                <View
                  style={[
                    styles.mark,
                    { backgroundColor: hasConflict ? c.errorBg : c.soft },
                  ]}
                >
                  <Glyph
                    name={categoryInfo[category].icon}
                    color={hasConflict ? c.error : c.primary}
                    size={21}
                  />
                </View>
                <View style={[styles.flex, { gap: 2 }]}>
                  <Txt kind="caption" color={c.muted} style={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
                    {categoryInfo[category].short}
                  </Txt>
                  <Txt kind="button" style={{ fontSize: 15, lineHeight: 20 }}>
                    {part?.name ?? 'Chưa chọn linh kiện'}
                  </Txt>
                  {part ? (
                    <Txt kind="mono" color={hasConflict ? c.error : c.primary}>
                      {catalogSpecs(part).map((s) => s.value).join(' · ')}
                    </Txt>
                  ) : null}
                </View>
                <Txt kind="small" color={hasConflict ? c.error : c.primary} style={{ fontWeight: '700' }}>
                  {part ? 'Đổi' : 'Chọn'}
                </Txt>
              </Pressable>

              {part ? (
                <IconButton
                  icon="cube-outline"
                  label={`Xem mô hình 3D của ${part.name}`}
                  onPress={() => setPreview3D(part)}
                />
              ) : null}
            </View>
          );
        })}
      </View>

      <BuildAiAdvisor selection={selection} />

      <View style={styles.stack}>
        {error ? <ErrorText>{error}</ErrorText> : null}
        {(saved || (savedParam === '1' && build && name === build.name && !changed)) && (
          <Chip tone="success">Cấu hình đã được lưu.</Chip>
        )}
        <Button
          label="Lưu cấu hình"
          icon="content-save-outline"
          fullWidth
          busy={busy}
          onPress={() => {
            void save('save');
          }}
        />
        <Button
          label="Bắt đầu lắp ráp 3D"
          icon="wrench-outline"
          variant="secondary"
          fullWidth
          disabled={!ready || busy}
          onPress={() => {
            void save('assembly');
          }}
        />
        {!ready && (
          <View style={[styles.row, { justifyContent: 'center', gap: 6 }]}>
            <Glyph name="lock-outline" size={14} color={c.muted} />
            <Txt kind="small" color={c.muted}>
              Chọn đủ 5 linh kiện và xử lý tất cả lỗi để mở lắp ráp.
            </Txt>
          </View>
        )}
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
