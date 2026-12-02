import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Image, Linking, Pressable, View } from 'react-native';
import {
  lesson4GroupLabels,
  lesson4PartByStt,
  lesson4Parts,
  tryDropLesson4,
} from '../domain/pcLesson4Model';
import { AnnotationDetailSheet } from './AnnotationDetailSheet';
import { DreamPc3DScene, dreamCameraPresets } from './DreamPc3DScene';
import type { DreamCameraPose, DreamCameraPresetKey } from './DreamPc3DScene';
import { Button, Card, Chip, Glyph, Heading, Txt, styles, useColors } from './kit';
import { getLessonVisual } from './partMedia';

type Lesson4Mode = 'exploded' | 'guided';
type Feedback = { tone: 'green' | 'warn'; title: string; body: string };

const explodeStops = [
  { label: '0% Đóng kín', value: 0 },
  { label: '35% Hé mở', value: 0.35 },
  { label: '70% Tách lớp', value: 0.7 },
  { label: '100% Bung nổ', value: 1 },
];

export function Lesson4Workspace() {
  const c = useColors();
  const [mode, setMode] = useState<Lesson4Mode>('exploded');
  const [explode, setExplode] = useState(0);
  const [fansRunning, setFansRunning] = useState(true);
  const [selectedStt, setSelectedStt] = useState(11);
  const [showPins, setShowPins] = useState(true);
  const [showGlass, setShowGlass] = useState(true);
  const [pose, setPose] = useState<DreamCameraPose>(dreamCameraPresets.iso.pose);

  // Guided 12-step installation state
  const [stepIndex, setStepIndex] = useState(0);
  const [installedCount, setInstalledCount] = useState(0);
  const [animFraction, setAnimFraction] = useState(0);
  const [animating, setAnimating] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [showHintTarget, setShowHintTarget] = useState(false);
  const [modalStt, setModalStt] = useState<number | null>(null);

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

  const currentStepPart = lesson4Parts[stepIndex] ?? lesson4Parts[lesson4Parts.length - 1];
  const allInstalled = installedCount >= lesson4Parts.length;
  const activePart = lesson4PartByStt(selectedStt);
  const photo = getLessonVisual(activePart.photoKey);
  const photoUrl = photo.url;

  function selectAnnotation(stt: number) {
    setSelectedStt(stt);
  }

  function switchMode(next: Lesson4Mode) {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setAnimating(false);
    setFeedback(null);
    setShowHintTarget(false);
    setMode(next);
    if (next === 'guided') {
      setSelectedStt(currentStepPart.stt);
    }
  }

  function installStep() {
    if (animating || allInstalled) return;
    const nextIdx = Math.min(lesson4Parts.length - 1, stepIndex + 1);
    const nextInstalled = Math.max(installedCount, stepIndex + 1);

    if (reducedMotion.current) {
      setInstalledCount(nextInstalled);
      setStepIndex(nextIdx);
      setAnimFraction(0);
      setSelectedStt(lesson4Parts[nextIdx].stt);
      return;
    }

    setAnimating(true);
    let start: number | undefined;
    const duration = 560;
    function tick(now: number) {
      if (!mounted.current) return;
      start ??= now;
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setAnimFraction(eased);
      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
        setAnimating(false);
        setInstalledCount(nextInstalled);
        setStepIndex(nextIdx);
        setAnimFraction(0);
        setSelectedStt(lesson4Parts[nextIdx].stt);
      }
    }
    rafRef.current = requestAnimationFrame(tick);
  }

  function handleDrop(draggedStt: number, droppedTargetStt: number | null) {
    if (animating || allInstalled) return;
    setSelectedStt(draggedStt);
    const res = tryDropLesson4(stepIndex, draggedStt, droppedTargetStt);
    if (!res.ok) {
      setShowHintTarget(true);
      setFeedback({
        tone: 'warn',
        title:
          res.reason === 'wrong_part'
            ? 'Sai linh kiện cho bước này'
            : res.reason === 'missed'
              ? 'Chưa thả trúng chốt'
              : 'Thả sai vị trí',
        body: res.message,
      });
      return;
    }
    setShowHintTarget(false);
    setFeedback({ tone: 'green', title: 'Đã lắp đúng', body: res.message });
    installStep();
  }

  function handleClickTarget(targetStt: number) {
    if (animating || allInstalled) return;
    if (targetStt !== currentStepPart.stt) {
      const wrong = lesson4PartByStt(targetStt);
      setShowHintTarget(true);
      setFeedback({
        tone: 'warn',
        title: 'Chưa đúng vị trí bước hiện tại',
        body: `Bước ${currentStepPart.stt} cần lắp "${currentStepPart.short}" vào "${currentStepPart.targetLabel}", không phải "${wrong.targetLabel}".`,
      });
      return;
    }
    setShowHintTarget(false);
    setFeedback({
      tone: 'green',
      title: 'Đã lắp đúng',
      body: `Đã lắp "${currentStepPart.short}" vào "${currentStepPart.targetLabel}".`,
    });
    installStep();
  }

  function jumpToStep(idx: number) {
    if (animating) return;
    setStepIndex(idx);
    setInstalledCount(idx);
    setAnimFraction(0);
    setFeedback(null);
    setShowHintTarget(false);
    setSelectedStt(lesson4Parts[idx].stt);
  }

  function resetGuided() {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setAnimating(false);
    setStepIndex(0);
    setInstalledCount(0);
    setAnimFraction(0);
    setFeedback(null);
    setShowHintTarget(false);
    setSelectedStt(lesson4Parts[0].stt);
  }

  return (
    <View style={styles.stack}>
      <View style={styles.wrap}>
        <Button
          label="Khám phá & Bung nổ 3D"
          icon="cube-unfolded"
          secondary={mode !== 'exploded'}
          onPress={() => switchMode('exploded')}
        />
        <Button
          label={`Thực hành lắp (${lesson4Parts.length} bước)`}
          icon="wrench-outline"
          secondary={mode !== 'guided'}
          onPress={() => switchMode('guided')}
        />
      </View>

      {mode === 'guided' && (
        <Card>
          <View style={styles.spread}>
            <Chip tone={allInstalled ? 'green' : 'neutral'}>
              {allInstalled
                ? `Đã lắp đủ ${lesson4Parts.length}/${lesson4Parts.length} cụm`
                : `Bước ${stepIndex + 1}/${lesson4Parts.length}: ${currentStepPart.short}`}
            </Chip>
            <Txt kind="button">
              {installedCount}/{lesson4Parts.length} cụm
            </Txt>
          </View>
          <View
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: lesson4Parts.length, now: installedCount }}
            style={{ height: 8, backgroundColor: c.soft, borderRadius: 5, overflow: 'hidden' }}
          >
            <View
              style={{
                height: '100%',
                width: `${(installedCount * 100) / lesson4Parts.length}%`,
                backgroundColor: c.primary,
              }}
            />
          </View>
          <Txt kind="small">
            Kéo "{currentStepPart.short}" đang trưng bày xung quanh thả vào chốt ⊕ "{currentStepPart.targetLabel}" (hoặc chạm vào linh kiện để xem chi tiết).
          </Txt>
          {feedback && (
            <View
              accessibilityLiveRegion="polite"
              style={{
                borderRadius: 10,
                paddingHorizontal: 10,
                paddingVertical: 8,
                gap: 2,
                backgroundColor: feedback.tone === 'green' ? c.soft : c.warnBg,
              }}
            >
              <Txt kind="small" color={feedback.tone === 'green' ? c.primary : c.warn} style={{ fontWeight: '800' }}>
                {feedback.title} · {feedback.body}
              </Txt>
            </View>
          )}
        </Card>
      )}

      <Card style={styles.group}>
        <DreamPc3DScene
          mode={mode}
          explode={explode}
          fansRunning={fansRunning}
          stepIndex={stepIndex}
          installedCount={installedCount}
          animFraction={animFraction}
          selectedStt={activePart.stt}
          showPins={showPins}
          showGlass={showGlass}
          highlightedTargetStt={showHintTarget ? currentStepPart.stt : undefined}
          pose={pose}
          onPoseChange={setPose}
          onSelectStt={selectAnnotation}
          onInspectStt={(stt) => {
            setSelectedStt(stt);
            setModalStt(stt);
          }}
          onDropPart={handleDrop}
          onClickTarget={handleClickTarget}
        />

        {mode === 'guided' && feedback && (
          <View
            accessibilityLiveRegion="polite"
            style={{
              borderRadius: 12,
              padding: 12,
              gap: 4,
              backgroundColor: feedback.tone === 'green' ? c.soft : c.warnBg,
            }}
          >
            <Txt kind="button" color={feedback.tone === 'green' ? c.primary : c.warn}>
              {feedback.title}
            </Txt>
            <Txt>{feedback.body}</Txt>
          </View>
        )}

        <View style={styles.stack}>
          <Txt kind="small">Góc nhìn & Hiển thị</Txt>
          <View style={styles.wrap}>
            {(Object.keys(dreamCameraPresets) as DreamCameraPresetKey[]).map((key) => (
              <Pressable
                key={key}
                accessibilityRole="button"
                onPress={() => setPose(dreamCameraPresets[key].pose)}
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
                  {dreamCameraPresets[key].label}
                </Txt>
              </Pressable>
            ))}

            <Pressable
              accessibilityRole="button"
              onPress={() => setFansRunning((v) => !v)}
              style={({ pressed }) => ({
                paddingHorizontal: 11,
                paddingVertical: 8,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: fansRunning ? c.primary : c.line,
                backgroundColor: fansRunning ? c.soft : c.surface,
                opacity: pressed ? 0.72 : 1,
              })}
            >
              <Txt kind="small" color={fansRunning ? c.primary : c.muted} style={{ fontWeight: '700' }}>
                {fansRunning ? '6 Quạt: Đang quay' : '6 Quạt: Tạm dừng'}
              </Txt>
            </Pressable>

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
                {showPins ? 'Số 1–12: Bật' : 'Số 1–12: Tắt'}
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
                label={`Lắp ${currentStepPart.short}`}
                icon="arrow-collapse-down"
                busy={animating}
                onPress={() => handleClickTarget(currentStepPart.stt)}
              />
            ) : (
              <Button label="Lắp lại từ đầu" icon="restart" onPress={resetGuided} />
            )}
            {stepIndex > 0 && (
              <Button
                label="Lùi bước"
                secondary
                disabled={animating}
                onPress={() => jumpToStep(stepIndex - 1)}
              />
            )}
            {!allInstalled && (
              <Button
                label="Lắp hết"
                secondary
                disabled={animating}
                onPress={() => {
                  setInstalledCount(lesson4Parts.length);
                  setStepIndex(lesson4Parts.length - 1);
                  setAnimFraction(0);
                  setFeedback({
                    tone: 'green',
                    title: 'Hoàn tất Bài 4',
                    body: 'Toàn bộ 12 cụm tản nước Custom Loop đã được lắp hoàn chỉnh.',
                  });
                }}
              />
            )}
          </View>
        )}
      </Card>

      <Card style={styles.group}>
        <View style={styles.spread}>
          <View style={styles.row}>
            <Chip tone="green">#{activePart.stt}</Chip>
            <Chip tone="neutral">{lesson4GroupLabels[activePart.group]}</Chip>
          </View>
          <Txt kind="small" color={c.muted}>
            Bài 4 · Custom Loop 3D
          </Txt>
        </View>
        <View>
          <Txt kind="heading">
            {activePart.stt}. {activePart.vietnamese}
          </Txt>
          <Txt kind="small" color={c.primary} style={{ fontWeight: '700' }}>
            English: {activePart.english}
          </Txt>
        </View>
        <Txt>{activePart.summary}</Txt>

        <View style={{ gap: 6 }}>
          <Chip tone="green">Ảnh linh kiện tham khảo</Chip>
          <Image
            source={photo.source}
            accessibilityLabel={photo.label}
            resizeMode="contain"
            style={{ width: '100%', height: 184, backgroundColor: c.soft, borderRadius: 12 }}
          />
          <Txt kind="small" color={c.muted}>
            {photo.label}
          </Txt>
          {photoUrl ? (
            <Pressable
              accessibilityRole="link"
              onPress={() => {
                void Linking.openURL(photoUrl).catch(() => {});
              }}
            >
              <Txt kind="small" color={c.primary}>
                {photo.author} · {photo.license}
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
          <Txt>{activePart.howTo}</Txt>
        </View>

        <View style={{ backgroundColor: c.warnBg, borderRadius: 12, padding: 12, gap: 4 }}>
          <View style={styles.row}>
            <Glyph name="alert-circle-outline" color={c.warn} size={18} />
            <Txt kind="button" color={c.warn}>
              Lưu ý kỹ thuật
            </Txt>
          </View>
          <Txt>{activePart.caution}</Txt>
        </View>
      </Card>

      <View style={styles.stack}>
        <Heading title="Danh sách 12 cụm bộ phận Bài 4 (Custom Loop)" />
        <View style={styles.wrap}>
          {lesson4Parts.map((part, idx) => {
            const active = activePart.stt === part.stt;
            const done = mode === 'guided' && idx < installedCount;
            return (
              <Pressable
                key={part.id}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => {
                  setSelectedStt(part.stt);
                  if (mode === 'guided' && idx < installedCount) jumpToStep(idx);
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
                  {part.stt}. {part.short}
                </Txt>
              </Pressable>
            );
          })}
        </View>
      </View>

      {modalStt !== null && (() => {
        const modalPart = lesson4PartByStt(modalStt);
        const canQuickInstall = mode === 'guided' && !allInstalled && modalPart.stt === currentStepPart.stt;
        return (
          <AnnotationDetailSheet
            data={{
              stt: modalPart.stt,
              total: lesson4Parts.length,
              english: modalPart.english,
              vietnamese: modalPart.vietnamese,
              groupLabel: lesson4GroupLabels[modalPart.group],
              photoKey: modalPart.photoKey,
              summary: modalPart.summary,
              howTo: modalPart.howTo,
              caution: modalPart.caution,
              howToTitle: 'Cách lắp đặt',
            }}
            onPrev={() => {
              const prev = modalStt <= 1 ? 12 : modalStt - 1;
              setSelectedStt(prev);
              setModalStt(prev);
            }}
            onNext={() => {
              const next = modalStt >= 12 ? 1 : modalStt + 1;
              setSelectedStt(next);
              setModalStt(next);
            }}
            onClose={() => setModalStt(null)}
            installAction={
              canQuickInstall
                ? {
                    label: `Lắp ${currentStepPart.short} vào ${currentStepPart.targetLabel}`,
                    onPress: () => {
                      setModalStt(null);
                      handleClickTarget(currentStepPart.stt);
                    },
                  }
                : undefined
            }
          />
        );
      })()}
    </View>
  );
}
