import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Image, Linking, Pressable, View } from 'react-native';
import {
  lesson3Annotations,
  lesson3AssemblySteps,
  lesson3GroupLabels,
  lesson3PartByStt,
  tryDropLesson3,
} from '../domain/pcLesson3Model';
import { AnnotationDetailSheet } from './AnnotationDetailSheet';
import { ComputerParts3DScene, lesson3CameraPresets } from './ComputerParts3DScene';
import type { Lesson3CameraPose, Lesson3CameraPresetKey } from './ComputerParts3DScene';
import { Button, Card, Chip, Glyph, Heading, Txt, styles, useColors } from './kit';
import { getLessonVisual } from './partMedia';

type Lesson3Mode = 'exploded' | 'guided';
type Feedback = { tone: 'green' | 'warn'; title: string; body: string };

const explodeStops = [
  { label: '0% Đóng kín', value: 0 },
  { label: '35% Hé mở', value: 0.35 },
  { label: '70% Tách lớp', value: 0.7 },
  { label: '100% Bung nổ', value: 1 },
];

export function Lesson3Workspace() {
  const c = useColors();
  const [mode, setMode] = useState<Lesson3Mode>('exploded');
  const [explode, setExplode] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [selectedStt, setSelectedStt] = useState(10);
  const [showPins, setShowPins] = useState(true);
  const [showCover, setShowCover] = useState(true);
  const [pose, setPose] = useState<Lesson3CameraPose>(lesson3CameraPresets.iso.pose);

  // Guided step-by-step state
  const [stepIndex, setStepIndex] = useState(0);
  const [installedCount, setInstalledCount] = useState(0);
  const [animFraction, setAnimFraction] = useState(0);
  const [animating, setAnimating] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [showHintSlot, setShowHintSlot] = useState(false);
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

  const currentStep = lesson3AssemblySteps[stepIndex] ?? lesson3AssemblySteps[lesson3AssemblySteps.length - 1];
  const allInstalled = installedCount >= lesson3AssemblySteps.length;
  const activePart = lesson3PartByStt(selectedStt);
  const photo = getLessonVisual(activePart.photoKey);
  const photoUrl = photo.url;

  function selectAnnotation(stt: number) {
    setSelectedStt(stt);
  }

  function switchMode(next: Lesson3Mode) {
    setPlaying(false);
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setAnimating(false);
    setFeedback(null);
    setShowHintSlot(false);
    setMode(next);
    if (next === 'guided') {
      setSelectedStt(currentStep.focusStt);
    }
  }

  function installStep() {
    if (animating || allInstalled) return;
    const nextIdx = Math.min(lesson3AssemblySteps.length - 1, stepIndex + 1);
    const nextInstalled = Math.max(installedCount, stepIndex + 1);

    if (reducedMotion.current) {
      setInstalledCount(nextInstalled);
      setStepIndex(nextIdx);
      setAnimFraction(0);
      setSelectedStt(lesson3AssemblySteps[nextIdx].focusStt);
      return;
    }

    setAnimating(true);
    let start: number | undefined;
    const duration = 680;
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
        setSelectedStt(lesson3AssemblySteps[nextIdx].focusStt);
      }
    }
    rafRef.current = requestAnimationFrame(tick);
  }

  function handleDrop(draggedStt: number, droppedStepIdx: number | null) {
    if (animating || allInstalled) return;
    setSelectedStt(draggedStt);
    const res = tryDropLesson3(stepIndex, draggedStt, droppedStepIdx);
    if (!res.ok) {
      setShowHintSlot(true);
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
    setShowHintSlot(false);
    setFeedback({ tone: 'green', title: 'Đã lắp đúng', body: res.message });
    installStep();
  }

  function handleClickTarget(targetStepIdx: number) {
    if (animating || allInstalled) return;
    if (targetStepIdx !== stepIndex) {
      const wrong = lesson3AssemblySteps[targetStepIdx];
      setShowHintSlot(true);
      setFeedback({
        tone: 'warn',
        title: 'Chưa đúng vị trí bước hiện tại',
        body: `Bước ${currentStep.order} cần lắp "${currentStep.short}" vào "${currentStep.targetLabel}", không phải "${wrong?.targetLabel ?? ''}".`,
      });
      return;
    }
    setShowHintSlot(false);
    setFeedback({
      tone: 'green',
      title: 'Đã lắp đúng',
      body: `Đã lắp "${currentStep.short}" vào "${currentStep.targetLabel}".`,
    });
    installStep();
  }

  function jumpToStep(idx: number) {
    if (animating) return;
    setStepIndex(idx);
    setInstalledCount(idx);
    setAnimFraction(0);
    setFeedback(null);
    setShowHintSlot(false);
    setSelectedStt(lesson3AssemblySteps[idx].focusStt);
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
    setShowHintSlot(false);
    setSelectedStt(lesson3AssemblySteps[0].focusStt);
  }

  return (
    <View style={styles.stack}>
      <View style={styles.wrap}>
        <Button
          label="Bung nổ & 17 Chú thích"
          icon="cube-unfolded"
          secondary={mode !== 'exploded'}
          onPress={() => switchMode('exploded')}
        />
        <Button
          label={`Thực hành lắp (${lesson3AssemblySteps.length} bước)`}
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
                ? `Đã lắp đủ ${lesson3AssemblySteps.length}/${lesson3AssemblySteps.length} bước`
                : `Bước ${stepIndex + 1}/${lesson3AssemblySteps.length}: ${currentStep.short}`}
            </Chip>
            <Txt kind="button">
              {installedCount}/{lesson3AssemblySteps.length} bước
            </Txt>
          </View>
          <View
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: lesson3AssemblySteps.length, now: installedCount }}
            style={{ height: 8, backgroundColor: c.soft, borderRadius: 5, overflow: 'hidden' }}
          >
            <View
              style={{
                height: '100%',
                width: `${(installedCount * 100) / lesson3AssemblySteps.length}%`,
                backgroundColor: c.primary,
              }}
            />
          </View>
          <Txt kind="small">{currentStep.action}</Txt>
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
        <ComputerParts3DScene
          mode={mode}
          explode={explode}
          playing={playing}
          stepIndex={stepIndex}
          installedCount={installedCount}
          animFraction={animFraction}
          selectedStt={selectedStt}
          showPins={showPins}
          showCover={showCover}
          highlightedStepIdx={showHintSlot ? stepIndex : undefined}
          pose={pose}
          onPoseChange={setPose}
          onSelectStt={selectAnnotation}
          onInspectStt={(stt) => {
            setSelectedStt(stt);
            setModalStt(stt);
          }}
          onPlayProgress={(fraction) => setExplode(fraction)}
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
            {(Object.keys(lesson3CameraPresets) as Lesson3CameraPresetKey[]).map((key) => (
              <Pressable
                key={key}
                accessibilityRole="button"
                onPress={() => setPose(lesson3CameraPresets[key].pose)}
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
                  {lesson3CameraPresets[key].label}
                </Txt>
              </Pressable>
            ))}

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
                {showPins ? 'Số 1–17: Bật' : 'Số 1–17: Tắt'}
              </Txt>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={() => setShowCover((v) => !v)}
              style={({ pressed }) => ({
                paddingHorizontal: 11,
                paddingVertical: 8,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: showCover ? c.primary : c.line,
                backgroundColor: showCover ? c.soft : c.surface,
                opacity: pressed ? 0.72 : 1,
              })}
            >
              <Txt kind="small" color={showCover ? c.primary : c.muted} style={{ fontWeight: '700' }}>
                {showCover ? 'Nắp hông: Hiện' : 'Nắp hông: Ẩn'}
              </Txt>
            </Pressable>
          </View>
        </View>

        {mode === 'exploded' ? (
          <View style={styles.stack}>
            <View style={styles.spread}>
              <Txt kind="button">Hoạt ảnh Take 01 / Độ bung nổ</Txt>
              <Chip tone="green">{Math.round(explode * 100)}%</Chip>
            </View>
            <View style={styles.wrap}>
              <Button
                label={playing ? 'Tạm dừng Take 01' : 'Phát Take 01'}
                icon={playing ? 'pause' : 'play'}
                onPress={() => setPlaying((v) => !v)}
              />
              {explodeStops.map((stop) => {
                const active = !playing && Math.abs(explode - stop.value) < 0.06;
                return (
                  <Button
                    key={stop.label}
                    label={stop.label}
                    secondary={!active}
                    onPress={() => {
                      setPlaying(false);
                      setExplode(stop.value);
                    }}
                  />
                );
              })}
            </View>
          </View>
        ) : (
          <View style={styles.wrap}>
            {!allInstalled ? (
              <Button
                label={`Lắp ${currentStep.short}`}
                icon="arrow-collapse-down"
                busy={animating}
                onPress={() => handleClickTarget(stepIndex)}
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
                  setInstalledCount(lesson3AssemblySteps.length);
                  setStepIndex(lesson3AssemblySteps.length - 1);
                  setAnimFraction(0);
                  setFeedback({
                    tone: 'green',
                    title: 'Hoàn tất Bài 3',
                    body: 'Toàn bộ 8 bước đã được lắp hoàn chỉnh vào thùng máy.',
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
            <Chip tone="neutral">{lesson3GroupLabels[activePart.group]}</Chip>
          </View>
          <Txt kind="small" color={c.muted}>
            Bài 3 · 17 chú thích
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
              Cách nhận biết & lắp đặt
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
        <Heading title="Bảng chú thích 17 linh kiện & ngoại vi" />
        <View
          style={{
            borderRadius: 14,
            borderWidth: 1,
            borderColor: c.line,
            overflow: 'hidden',
            backgroundColor: c.surface,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              backgroundColor: c.hero,
              paddingHorizontal: 10,
              paddingVertical: 9,
              gap: 8,
            }}
          >
            <Txt kind="small" color="#F0FCF2" style={{ width: 32, fontWeight: '800' }}>
              STT
            </Txt>
            <Txt kind="small" color="#F0FCF2" style={{ flex: 1, fontWeight: '800' }}>
              English
            </Txt>
            <Txt kind="small" color="#F0FCF2" style={{ flex: 1.15, fontWeight: '800' }}>
              Tiếng Việt
            </Txt>
          </View>

          {lesson3Annotations.map((item, idx) => {
            const selected = item.stt === selectedStt;
            return (
              <Pressable
                key={item.stt}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => selectAnnotation(item.stt)}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingHorizontal: 10,
                  paddingVertical: 10,
                  gap: 8,
                  borderTopWidth: idx === 0 ? 0 : 1,
                  borderTopColor: c.line,
                  backgroundColor: selected ? c.soft : idx % 2 === 1 ? c.bg : c.surface,
                  opacity: pressed ? 0.72 : 1,
                })}
              >
                <View
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 13,
                    backgroundColor: selected ? c.primary : c.line,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 6,
                  }}
                >
                  <Txt kind="small" color={selected ? '#FFFFFF' : c.ink} style={{ fontSize: 11, fontWeight: '800' }}>
                    {item.stt}
                  </Txt>
                </View>
                <Txt
                  kind="small"
                  color={selected ? c.primary : c.ink}
                  style={{ flex: 1, fontWeight: selected ? '800' : '600' }}
                >
                  {item.english}
                </Txt>
                <Txt
                  kind="small"
                  color={selected ? c.primary : c.ink}
                  style={{ flex: 1.15, fontWeight: selected ? '800' : '700' }}
                >
                  {item.vietnamese}
                </Txt>
              </Pressable>
            );
          })}
        </View>
      </View>

      {mode === 'guided' && (
        <View style={styles.stack}>
          <Heading title="Trình tự 8 bước thực hành Bài 3" />
          <View style={styles.wrap}>
            {lesson3AssemblySteps.map((step, idx) => {
              const active = idx === stepIndex;
              const done = idx < installedCount;
              return (
                <Pressable
                  key={step.id}
                  accessibilityRole="button"
                  onPress={() => jumpToStep(idx)}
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
                    {step.order}. {step.short}
                  </Txt>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      {modalStt !== null && (() => {
        const modalPart = lesson3PartByStt(modalStt);
        const canQuickInstall =
          mode === 'guided' &&
          !allInstalled &&
          (currentStep.focusStt === modalPart.stt ||
            (currentStep.id === 'L3_S01' && modalPart.stt >= 2 && modalPart.stt <= 10) ||
            (currentStep.id === 'L3_S08' && (modalPart.stt === 16 || modalPart.stt === 17)));
        return (
          <AnnotationDetailSheet
            data={{
              stt: modalPart.stt,
              total: lesson3Annotations.length,
              english: modalPart.english,
              vietnamese: modalPart.vietnamese,
              groupLabel: lesson3GroupLabels[modalPart.group],
              photoKey: modalPart.photoKey,
              summary: modalPart.summary,
              howTo: modalPart.howTo,
              caution: modalPart.caution,
            }}
            onPrev={() => {
              const prev = modalStt <= 1 ? 17 : modalStt - 1;
              setSelectedStt(prev);
              setModalStt(prev);
            }}
            onNext={() => {
              const next = modalStt >= 17 ? 1 : modalStt + 1;
              setSelectedStt(next);
              setModalStt(next);
            }}
            onClose={() => setModalStt(null)}
            installAction={
              canQuickInstall
                ? {
                    label: `Lắp ${currentStep.short} vào ${currentStep.targetLabel}`,
                    onPress: () => {
                      setModalStt(null);
                      handleClickTarget(stepIndex);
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
