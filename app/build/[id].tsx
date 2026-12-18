import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useProgress } from '../../src/data/progress';
import {
  buildPresets,
  catalogCategoryInfo,
  catalogSpecs,
  categories,
  categoryInfo,
  faultyMemory,
  getCatalogPart,
  getPart,
  isCategory,
  isOptionalCategory,
  optionalCategories,
  optionalChoices,
  selectionKey,
} from '../../src/domain/catalog';
import type { Category, OptionalCategory, Part, RuleId, Selection } from '../../src/domain/catalog';
import {
  canAssemble,
  categoryParts,
  evaluate,
  evaluatePowerAdvisory,
  formatBuildName,
  requiredPsuWatts,
  resumeStep,
  updateBuild,
} from '../../src/domain/learning';
import type { Build, Check } from '../../src/domain/learning';
import { useI18n } from '../../src/ui/i18n';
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

function ruleComparisonText(
  check: Check,
  selection: Selection,
  pendingLabel: string,
  passLabel: string,
): string {
  const board = getPart(selection.board);
  const cpu = getPart(selection.cpu);
  const memory = getPart(selection.memory);
  const storage = getPart(selection.storage);

  if (check.status === 'conflict') {
    if (check.ruleId === 'C04') return `${check.observed} < ${check.accepted[0].replace('≥ ', '')}`;
    if (check.ruleId === 'C05' && check.accepted[0]?.startsWith('≤')) return `${check.observed} > ${check.accepted[0].replace('≤ ', '')}`;
    if (check.ruleId === 'C05' || check.ruleId === 'C06') return `${check.observed} ∉ ${check.accepted.join('/')}`;
    return `${check.observed} ≠ ${check.accepted.join('/')}`;
  }
  if (check.status === 'pending') return pendingLabel;
  if (check.ruleId === 'C04') {
    const psu = getPart(selection.psu);
    const required = requiredPsuWatts(selection);
    if (psu?.category === 'psu' && required !== null) return `${psu.watts}W ≥ ${required}W`;
  }
  if (check.ruleId === 'C05') {
    const cooler = getCatalogPart(selection.cooler);
    if (cooler?.category === 'cooler' && cpu?.category === 'cpu') return `${cpu.socket} ∈ ${cooler.sockets.join('/')}`;
  }
  if (check.ruleId === 'C06') {
    const pc = getCatalogPart(selection.case);
    if (pc?.category === 'case' && board?.category === 'board') return `${board.formFactor} ∈ ${pc.formFactors.join('/')}`;
  }
  if (check.ruleId === 'C01' && cpu?.category === 'cpu' && board?.category === 'board') {
    return `${cpu.socket} = ${board.socket}`;
  }
  if (check.ruleId === 'C02' && memory?.category === 'memory' && board?.category === 'board') {
    return `${memory.memoryType} ∈ ${board.memory.join('/')}`;
  }
  if (check.ruleId === 'C03' && storage?.category === 'storage' && board?.category === 'board') {
    return `${storage.storageInterface} ∈ ${board.interfaces.join('/')}`;
  }
  return passLabel;
}

export default function BuildRoute() {
  const params = useLocalSearchParams<{ id: string; example?: string }>();
  const { state } = useProgress();
  const { t } = useI18n();
  const build = params.id === 'new' ? undefined : state.builds.find((item) => item.id === params.id);
  if (!build && params.id !== 'new') {
    return (
      <Screen back fallback="/builds" title={t('build.summaryTitle')}>
        <Empty
          title={t('build.notFoundTitle')}
          detail={t('build.notFoundDetail')}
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
  const [picker, setPicker] = useState<Category | OptionalCategory | null>(null);
  const [preview3D, setPreview3D] = useState<Part | null>(null);
  const [confirm, setConfirm] = useState<'save' | 'assembly' | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [nameError, setNameError] = useState(false);
  const [saved, setSaved] = useState(false);
  const nameInput = useRef<TextInput>(null);
  const { saveBuild } = useProgress();
  const { t, locale, categoryLabel, categoryShort, ruleLabel, presetLabel } = useI18n();
  const router = useRouter();
  const c = useColors();

  const results = evaluate(selection);
  const powerAdvisory = evaluatePowerAdvisory(selection, locale);
  const ready = canAssemble(selection);
  const picked = categories.filter((key) => selection[key]).length;
  const changed = build && selectionKey(build.selection) !== selectionKey(selection);
  const conflictCount = results.filter((r) => r.status === 'conflict').length;
  const passCount = results.filter((r) => r.status === 'pass').length;
  const totalCheckCount = results.length;

  const conflictCategories = new Set<string>();
  for (const r of results) {
    if (r.status === 'conflict') conflictCategories.add(r.part.category);
  }

  function choose(category: string, id: string) {
    if (!isCategory(category) && !isOptionalCategory(category)) return;
    setSelection((current) => ({ ...current, [category]: id }));
    setSaved(false);
    setError('');
    setPicker(null);
  }

  function applyPreset(presetId: string) {
    const preset = buildPresets.find((item) => item.id === presetId);
    if (!preset) return;
    setSelection({ ...preset.selection });
    if (
      !name.trim() ||
      buildPresets.some((p) => p.label === name.trim() || presetLabel(p.id) === name.trim())
    ) {
      setName(presetLabel(preset.id));
    }
    setNameError(false);
    setSaved(false);
    setError('');
  }

  async function save(target: 'save' | 'assembly', acknowledged = false) {
    const clean = formatBuildName(name);
    if (!clean) {
      setNameError(true);
      setError(t('build.nameSaveError'));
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
      setError(t('build.saveError'));
    } finally {
      setBusy(false);
    }
  }

  const { saved: savedParam } = useLocalSearchParams<{ saved?: string }>();
  const summaryBg = conflictCount > 0 ? c.errorBg : ready ? c.successSoft : c.surface;
  const summaryBorder = conflictCount > 0 ? c.error : ready ? c.success : c.line;

  function clearOptional(category: OptionalCategory) {
    setSelection((current) => {
      const next = { ...current };
      delete next[category];
      return next;
    });
    setSaved(false);
    setError('');
    setPicker(null);
  }

  return (
    <Screen
      back
      fallback="/builds"
      eyebrow={t('build.eyebrow')}
      title={name.trim() || (build ? t('build.summaryTitle') : t('build.newTitle'))}
      action={
        <IconButton
          icon="content-save-outline"
          label={t('build.quickSave')}
          onPress={() => {
            void save('save');
          }}
        />
      }
    >
      {/* Name & Presets */}
      <View style={styles.stack}>
        <View style={{ gap: 6 }}>
          <Txt kind="button">{t('build.nameLabel')}</Txt>
          <TextInput
            ref={nameInput}
            value={name}
            accessibilityLabel={t('build.nameLabel')}
            onChangeText={(value) => {
              setName(value);
              setSaved(false);
              if (value.trim()) {
                setNameError(false);
                setError('');
              }
            }}
            placeholder={t('build.namePlaceholder')}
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
            {t('build.nameHint')}
          </Txt>
          {nameError && <ErrorText>{t('build.nameError')}</ErrorText>}
        </View>

        {!build && (
          <View style={{ gap: 8 }}>
            <Txt kind="small" color={c.muted}>
              {t('build.presetsLabel')}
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
                      {presetLabel(preset.id)}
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
                ? t('build.conflictsHeader', { count: conflictCount })
                : ready
                  ? t('build.allPassHeader')
                  : t('build.checkingHeader')}
            </Txt>
            <Txt kind="small" color={c.ink}>
              {conflictCount > 0
                ? t('build.checksFailSub', { pass: passCount, total: totalCheckCount })
                : ready
                  ? t('build.checksPassSub', { total: totalCheckCount })
                  : t('build.pickedSub', { picked })}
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
                    borderBottomWidth: idx < results.length - 1 ? 1 : 0,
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
                    {ruleLabel(result.ruleId as RuleId)}
                  </Txt>
                </View>
                <Txt kind="mono" color={isConf ? c.error : isPass ? c.success : c.muted}>
                  {ruleComparisonText(result, selection, t('build.pendingShort'), t('build.passShort'))}
                </Txt>
              </View>
            );
          })}

        </View>
      </Card>

      {powerAdvisory?.status === 'warn' && (
        <Card style={{ backgroundColor: c.warnBg, borderColor: c.warn }}>
          <View style={styles.row}>
            <Glyph name="flash-alert-outline" color={c.warn} size={20} />
            <Txt kind="button" color={c.warn}>
              {t('build.psuWarnTitle')}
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
        <Heading title={t('build.partsHeading')} action={<Chip tone="info">{t('build.pickedChip', { picked })}</Chip>} />
        {categories.map((category) => {
          const part = getPart(selection[category]);
          const hasConflict = conflictCategories.has(category);
          return (
            <View key={category} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={categoryLabel(category)}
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
                    {categoryShort(category)}
                  </Txt>
                  <Txt kind="button" style={{ fontSize: 15, lineHeight: 20 }}>
                    {part?.name ?? t('build.unselected')}
                  </Txt>
                  {part ? (
                    <Txt kind="mono" color={hasConflict ? c.error : c.primary}>
                      {catalogSpecs(part).map((s) => s.value).join(' · ')}
                    </Txt>
                  ) : null}
                </View>
                <Txt kind="small" color={hasConflict ? c.error : c.primary} style={{ fontWeight: '700' }}>
                  {part ? t('build.change') : t('build.select')}
                </Txt>
              </Pressable>

              {part ? (
                <IconButton
                  icon="cube-outline"
                  label={part.name}
                  onPress={() => setPreview3D(part)}
                />
              ) : null}
            </View>
          );
        })}
      </View>

      {/* Optional advanced slots */}
      <View style={styles.stack}>
        <Heading title={t('build.optionalHeading')} />
        <Txt kind="small" color={c.muted}>
          {t('build.optionalHint')}
        </Txt>
        {optionalCategories.map((category) => {
          const part = getCatalogPart(selection[category]);
          const hasConflict = conflictCategories.has(category);
          return (
            <Pressable
              key={category}
              accessibilityRole="button"
              accessibilityLabel={categoryLabel(category)}
              onPress={() => setPicker(category)}
              style={({ pressed }) => [
                styles.action,
                {
                  backgroundColor: c.surface,
                  borderColor: hasConflict ? c.error : c.line,
                  borderWidth: hasConflict ? 1.5 : 1,
                  opacity: pressed ? 0.78 : 1,
                },
              ]}
            >
              <View style={[styles.mark, { backgroundColor: hasConflict ? c.errorBg : c.soft }]}>
                <Glyph name={catalogCategoryInfo[category].icon} color={hasConflict ? c.error : c.primary} size={21} />
              </View>
              <View style={[styles.flex, { gap: 2 }]}>
                <Txt kind="caption" color={c.muted} style={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  {categoryShort(category)}
                </Txt>
                <Txt kind="button" style={{ fontSize: 15, lineHeight: 20 }}>
                  {part?.name ?? t('build.optionalNone')}
                </Txt>
                {part ? (
                  <Txt kind="mono" color={hasConflict ? c.error : c.primary}>
                    {catalogSpecs(part).map((s) => s.value).join(' · ')}
                  </Txt>
                ) : null}
              </View>
              <Txt kind="small" color={hasConflict ? c.error : c.primary} style={{ fontWeight: '700' }}>
                {part ? t('build.change') : t('build.optionalAdd')}
              </Txt>
            </Pressable>
          );
        })}
      </View>

      <BuildAiAdvisor selection={selection} />

      <View style={styles.stack}>
        {error ? <ErrorText>{error}</ErrorText> : null}
        {(saved || (savedParam === '1' && build && name === build.name && !changed)) && (
          <Chip tone="success">{t('build.savedChip')}</Chip>
        )}
        <Button
          label={t('build.saveBtn')}
          icon="content-save-outline"
          fullWidth
          busy={busy}
          onPress={() => {
            void save('save');
          }}
        />
        <Button
          label={t('build.startAssemblyBtn')}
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
              {t('build.lockedHint')}
            </Txt>
          </View>
        )}
      </View>

      {picker && (
        <Sheet
          title={t('build.pickTitle', { category: categoryLabel(picker).toLocaleLowerCase() })}
          close={() => setPicker(null)}
        >
          {isOptionalCategory(picker) && selection[picker] ? (
            <Button
              label={t('build.optionalNone')}
              variant="secondary"
              fullWidth
              onPress={() => clearOptional(picker)}
            />
          ) : null}
          {(isOptionalCategory(picker) ? optionalChoices(picker) : categoryParts(picker)).map((part) => (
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
        <Sheet title={t('build.previewTitle', { name: preview3D.name })} close={() => setPreview3D(null)}>
          <Part3DViewer part={preview3D} />
          <Txt>{preview3D.summary}</Txt>
        </Sheet>
      )}

      {confirm && (
        <Sheet title={t('build.resetModalTitle')} close={() => setConfirm(null)}>
          <Txt>{t('build.resetModalBody')}</Txt>
          <View style={styles.wrap}>
            <Button label={t('build.reviewBtn')} secondary onPress={() => setConfirm(null)} />
            <Button
              label={t('build.saveResetBtn')}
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
