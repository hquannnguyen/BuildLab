import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Image, Linking, Pressable, View } from 'react-native';
import { desktopPcParts, partById, proDesktopPcParts, proGroupLabels, proPartById } from '../src/domain/desktopPcModel';
import type { PcBuildProfile, PcPartId, ProPcPartId } from '../src/domain/desktopPcModel';
import { DesktopPc3DScene, cameraPresets } from '../src/ui/DesktopPc3DScene';
import type { CameraPose } from '../src/ui/DesktopPc3DScene';
import { Lesson3Workspace } from '../src/ui/Lesson3Workspace';
import { Lesson4Workspace } from '../src/ui/Lesson4Workspace';
import { Button, Card, Chip, Glyph, Heading, Screen, Txt, styles, useColors } from '../src/ui/kit';
import { bomPartPhoto } from '../src/ui/partMedia';

type ViewMode = 'workbench' | 'guided' | 'exploded';
type Pc3dModelChoice = PcBuildProfile | 'lesson3' | 'lesson4';

const explodeStops = [
  { label: '0% Đóng kín', value: 0 },
  { label: '35% Hé mở', value: 0.35 },
  { label: '70% Tách lớp', value: 0.7 },
  { label: '100% Bung nổ', value: 1 },
];

export default function DesktopPc3DRoute() {
  const params = useLocalSearchParams<{ profile?: string }>();
  const c = useColors();
  const [modelChoice, setModelChoice] = useState<Pc3dModelChoice>(() => {
    const queryProfile =
      params.profile ??
      (typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('profile') ?? undefined : undefined);
    return queryProfile === 'lesson4'
      ? 'lesson4'
      : queryProfile === 'lesson3'
        ? 'lesson3'
        : queryProfile === 'standard'
          ? 'standard'
          : 'pro';
  });
  const profile: PcBuildProfile = modelChoice === 'standard' ? 'standard' : 'pro';
  const [mode, setMode] = useState<ViewMode>('workbench');
  const [pose, setPose] = useState<CameraPose>(cameraPresets.iso.pose);
  const [showGlass, setShowGlass] = useState(true);
  const [showPins, setShowPins] = useState(true);

  const bomParts = profile === 'pro' ? proDesktopPcParts : desktopPcParts;
  const allIds = bomParts.map((part) => part.id);

  // Exploded view state
  const [explode, setExplode] = useState(0.35);
  const [selectedId, setSelectedId] = useState<string>('motherboard');

  // Guided step-by-step assembly state
  const [stepIndex, setStepIndex] = useState(0);
  const [installedCount, setInstalledCount] = useState(0);
  const [animFraction, setAnimFraction] = useState(0);
  const [animating, setAnimating] = useState(false);

  const mounted = useRef(true);
  const reducedMotion = useRef(false);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    mounted.current = true;
    void AccessibilityInfo.isReduceMotionEnabled().then(
      (v) => {
        reducedMotion.current = v;
      },
      () => {},
    );
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (v) => {
      reducedMotion.current = v;
    });
    return () => {
      mounted.current = false;
      sub.remove();
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const currentGuidedPart = bomParts[stepIndex] ?? bomParts[bomParts.length - 1];
  const allInstalled = installedCount >= bomParts.length;
  const inspectedPart =
    mode !== 'exploded'
      ? currentGuidedPart
      : profile === 'pro'
        ? proPartById(selectedId as ProPcPartId)
        : partById(selectedId as PcPartId);
  const inspectedPhoto = bomPartPhoto(inspectedPart.id);

  const guidedVisibleIds: string[] =
    mode === 'workbench'
      ? bomParts.slice(0, installedCount).map((p) => p.id)
      : allInstalled
        ? allIds
        : bomParts.slice(0, Math.max(installedCount, stepIndex + 1)).map((p) => p.id);

  useEffect(() => {
    if (
      params.profile === 'lesson4' ||
      params.profile === 'lesson3' ||
      params.profile === 'standard' ||
      params.profile === 'pro'
    ) {
      setModelChoice(params.profile);
    }
  }, [params.profile]);

  function switchModel(next: Pc3dModelChoice) {
    if (next === modelChoice) return;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setAnimating(false);
    setModelChoice(next);
    setStepIndex(0);
    setInstalledCount(0);
    setAnimFraction(0);
    setSelectedId('motherboard');
  }

  function installCurrentStep() {
    if (animating || allInstalled) return;
    const targetNextIndex = Math.min(bomParts.length - 1, stepIndex + 1);
    const nextInstalled = Math.max(installedCount, stepIndex + 1);

    if (reducedMotion.current) {
      setInstalledCount(nextInstalled);
      setStepIndex(targetNextIndex);
      setAnimFraction(0);
      return;
    }

    setAnimating(true);
    let startTime: number | undefined;
    const duration = 520;

    function tick(now: number) {
      if (!mounted.current) return;
      startTime ??= now;
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setAnimFraction(eased);
      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
        setAnimating(false);
        setInstalledCount(nextInstalled);
        setStepIndex(targetNextIndex);
        setAnimFraction(0);
      }
    }

    rafRef.current = requestAnimationFrame(tick);
  }

  function resetGuided() {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setAnimating(false);
    setInstalledCount(0);
    setStepIndex(0);
    setAnimFraction(0);
  }

  function selectGuidedStep(index: number) {
    if (animating) return;
    setStepIndex(index);
    setInstalledCount(index);
    setAnimFraction(0);
  }

  return (
    <Screen
      back
      fallback="/"
      title="Mô hình Desktop PC 3D"
      detail="Thực hành 4 bản 3D: Cơ bản (16 cụm), Chi tiết (22 cụm), Bài 3 (17 chú thích GLB) & Bài 4 (Custom Water Cooling)."
    >
      <Card>
        <Txt kind="small">Chọn bài thực hành mô hình 3D</Txt>
        <View style={styles.wrap}>
          <Button
            label="Bài 4 · PC Tản nước Custom (12 cụm GLB)"
            icon="water-pump"
            secondary={modelChoice !== 'lesson4'}
            onPress={() => switchModel('lesson4')}
          />
          <Button
            label="Bài 3 · PC Đầy đủ & 17 chú thích (GLB)"
            icon="monitor-screenshot"
            secondary={modelChoice !== 'lesson3'}
            onPress={() => switchModel('lesson3')}
          />
          <Button
            label="Bài 2 · PC Chi tiết cao + Dây (22 cụm)"
            icon="water"
            secondary={modelChoice !== 'pro'}
            onPress={() => switchModel('pro')}
          />
          <Button
            label="Bài 1 · PC Học tập cơ bản (16 cụm)"
            icon="cube-outline"
            secondary={modelChoice !== 'standard'}
            onPress={() => switchModel('standard')}
          />
        </View>
      </Card>

      {modelChoice === 'lesson4' ? (
        <Lesson4Workspace />
      ) : modelChoice === 'lesson3' ? (
        <Lesson3Workspace />
      ) : (
        <>

      <View style={styles.wrap}>
        <Button
          label={`Bàn lắp ráp (${bomParts.length})`}
          icon="desk"
          secondary={mode !== 'workbench'}
          onPress={() => setMode('workbench')}
        />
        <Button
          label="Lắp trong máy"
          icon="wrench-outline"
          secondary={mode !== 'guided'}
          onPress={() => setMode('guided')}
        />
        <Button
          label="Bung nổ 3D (Exploded)"
          icon="cube-unfolded"
          secondary={mode !== 'exploded'}
          onPress={() => setMode('exploded')}
        />
      </View>

      {mode !== 'exploded' && (
        <Card>
          <View style={styles.spread}>
            <Chip tone={allInstalled ? 'green' : 'neutral'}>
              {allInstalled ? `Đã lắp đủ ${bomParts.length}/${bomParts.length}` : `Bước ${stepIndex + 1}/${bomParts.length}`}
            </Chip>
            <Txt kind="button">
              {installedCount}/{bomParts.length} bộ phận vào chỗ
            </Txt>
          </View>
          <View
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: bomParts.length, now: installedCount }}
            style={{ height: 8, backgroundColor: c.soft, borderRadius: 5, overflow: 'hidden' }}
          >
            <View
              style={{
                height: '100%',
                width: `${(installedCount * 100) / bomParts.length}%`,
                backgroundColor: c.primary,
              }}
            />
          </View>
        </Card>
      )}

      <Card style={styles.group}>
        <DesktopPc3DScene
          profile={profile}
          workbench={mode === 'workbench'}
          visibleIds={mode !== 'exploded' ? guidedVisibleIds : allIds}
          selectedId={mode === 'exploded' ? selectedId : undefined}
          activeId={mode !== 'exploded' && !allInstalled ? currentGuidedPart.id : undefined}
          activeFraction={mode !== 'exploded' ? (allInstalled ? 1 : animFraction) : 1}
          explode={mode === 'exploded' ? explode : 0}
          showGlass={showGlass}
          showPins={showPins}
          pose={pose}
          onPoseChange={setPose}
          onSelectPart={(id) => {
            if (mode === 'exploded') {
              setSelectedId(id);
            } else {
              const idx = bomParts.findIndex((p) => p.id === id);
              if (idx >= 0) selectGuidedStep(idx);
            }
          }}
        />

        <View style={styles.stack}>
          <Txt kind="small">Góc nhìn nhanh</Txt>
          <View style={styles.wrap}>
            {(Object.keys(cameraPresets) as (keyof typeof cameraPresets)[]).map((key) => (
              <Pressable
                key={key}
                accessibilityRole="button"
                onPress={() => setPose(cameraPresets[key].pose)}
                style={({ pressed }) => ({
                  paddingHorizontal: 11,
                  paddingVertical: 8,
                  borderRadius: 10,
                  borderWidth: 1,
                  borderColor: c.line,
                  backgroundColor: c.soft,
                  opacity: pressed ? 0.72 : 1,
                })}
              >
                <Txt kind="small" color={c.primary} style={{ fontWeight: '700' }}>
                  {cameraPresets[key].label}
                </Txt>
              </Pressable>
            ))}
            <Pressable
              accessibilityRole="button"
              onPress={() => setShowGlass((v) => !v)}
              style={({ pressed }) => ({
                paddingHorizontal: 11,
                paddingVertical: 8,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: showGlass ? c.primary : c.line,
                backgroundColor: showGlass ? c.soft : c.surface,
                opacity: pressed ? 0.72 : 1,
              })}
            >
              <Txt kind="small" color={showGlass ? c.primary : c.muted} style={{ fontWeight: '700' }}>
                {showGlass ? 'Kính: Hiện' : 'Kính: Ẩn'}
              </Txt>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => setShowPins((v) => !v)}
              style={({ pressed }) => ({
                paddingHorizontal: 11,
                paddingVertical: 8,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: showPins ? c.primary : c.line,
                backgroundColor: showPins ? c.soft : c.surface,
                opacity: pressed ? 0.72 : 1,
              })}
            >
              <Txt kind="small" color={showPins ? c.primary : c.muted} style={{ fontWeight: '700' }}>
                {showPins ? 'Nhãn 3D: Bật' : 'Nhãn 3D: Tắt'}
              </Txt>
            </Pressable>
          </View>
        </View>

        {mode === 'exploded' ? (
          <View style={styles.stack}>
            <View style={styles.spread}>
              <Txt kind="button">Độ bung nổ mô hình</Txt>
              <Chip tone="green">{Math.round(explode * 100)}%</Chip>
            </View>
            <View style={styles.wrap}>
              {explodeStops.map((stop) => {
                const active = Math.abs(explode - stop.value) < 0.05;
                return (
                  <Button
                    key={stop.label}
                    label={stop.label}
                    secondary={!active}
                    onPress={() => setExplode(stop.value)}
                  />
                );
              })}
            </View>
          </View>
        ) : (
          <View style={styles.wrap}>
            {!allInstalled ? (
              <Button
                label={`Lắp ${currentGuidedPart.short}`}
                icon="arrow-collapse-down"
                busy={animating}
                onPress={installCurrentStep}
              />
            ) : (
              <Button label="Lắp lại từ đầu" icon="restart" onPress={resetGuided} />
            )}
            {stepIndex > 0 && (
              <Button
                label="Lùi bước"
                secondary
                disabled={animating}
                onPress={() => selectGuidedStep(stepIndex - 1)}
              />
            )}
            {!allInstalled && (
              <Button
                label="Lắp hết"
                secondary
                disabled={animating}
                onPress={() => {
                  setInstalledCount(bomParts.length);
                  setStepIndex(bomParts.length - 1);
                  setAnimFraction(0);
                }}
              />
            )}
          </View>
        )}
      </Card>

      <Card style={styles.group}>
        <View style={styles.spread}>
          <View style={styles.row}>
            <Chip tone="green">{inspectedPart.code}</Chip>
            <Chip tone="neutral">{proGroupLabels[inspectedPart.group]}</Chip>
          </View>
          <Txt kind="small" color={c.muted}>
            SL: {inspectedPart.qty}
          </Txt>
        </View>
        <Txt kind="heading">
          {inspectedPart.order}. {inspectedPart.name}
        </Txt>
        <Txt>{inspectedPart.summary}</Txt>

        <View style={{ gap: 6 }}>
          <Chip tone="green">Ảnh linh kiện thật</Chip>
          <Image
            source={inspectedPhoto.source}
            accessibilityLabel={inspectedPhoto.label}
            resizeMode="contain"
            style={{ width: '100%', height: 196, backgroundColor: c.soft, borderRadius: 12 }}
          />
          <Txt kind="small" color={c.muted}>
            {inspectedPhoto.label}
          </Txt>
          {inspectedPhoto.url ? (
            <Pressable
              accessibilityRole="link"
              onPress={() => {
                void Linking.openURL(inspectedPhoto.url).catch(() => {});
              }}
              style={{ minHeight: 36, justifyContent: 'center' }}
            >
              <Txt kind="small" color={c.primary}>
                {inspectedPhoto.author} · {inspectedPhoto.license}
              </Txt>
            </Pressable>
          ) : null}
        </View>

        <View style={{ backgroundColor: c.soft, borderRadius: 12, padding: 12, gap: 4 }}>
          <View style={styles.row}>
            <Glyph name="wrench-outline" color={c.primary} size={18} />
            <Txt kind="button" color={c.primary}>
              Cách lắp đặt
            </Txt>
          </View>
          <Txt>{inspectedPart.howTo}</Txt>
        </View>

        <View style={{ backgroundColor: c.warnBg, borderRadius: 12, padding: 12, gap: 4 }}>
          <View style={styles.row}>
            <Glyph name="alert-circle-outline" color={c.warn} size={18} />
            <Txt kind="button" color={c.warn}>
              Lưu ý kỹ thuật
            </Txt>
          </View>
          <Txt>{inspectedPart.caution}</Txt>
        </View>

        <View style={styles.spread}>
          <Txt kind="muted">Chốt / ốc giữ</Txt>
          <Txt kind="button" style={{ flexShrink: 1, textAlign: 'right' }}>
            {inspectedPart.fasteners}
          </Txt>
        </View>
      </Card>

      <View style={styles.stack}>
        <Heading title={`Danh sách ${bomParts.length} cụm bộ phận (BOM)`} />
        <View style={styles.wrap}>
          {bomParts.map((part, idx) => {
            const active = inspectedPart.id === part.id;
            const done = mode !== 'exploded' && idx < installedCount;
            return (
              <Pressable
                key={part.id}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => {
                  if (mode === 'exploded') setSelectedId(part.id);
                  else selectGuidedStep(idx);
                }}
                style={({ pressed }) => ({
                  paddingHorizontal: 11,
                  paddingVertical: 9,
                  borderRadius: 11,
                  borderWidth: 1.5,
                  borderColor: active ? c.primary : c.line,
                  backgroundColor: active ? c.soft : c.surface,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  opacity: pressed ? 0.72 : 1,
                })}
              >
                {done && <Glyph name="check-circle" color={c.primary} size={16} />}
                <Txt kind="small" color={active ? c.primary : c.ink} style={{ fontWeight: '700' }}>
                  {part.order}. {part.short}
                </Txt>
              </Pressable>
            );
          })}
        </View>
      </View>
        </>
      )}
    </Screen>
  );
}
