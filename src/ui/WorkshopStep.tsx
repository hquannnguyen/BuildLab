import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Image, Pressable, View } from 'react-native';
import { assemblyLesson, availableTargets, inspectDeskPart, place, slotText, tryDropAsset } from '../domain/assembly';
import type { AssetId, SlotId } from '../domain/assembly';
import type { Build, StepId } from '../domain/learning';
import { useRouter } from 'expo-router';
import { AssetPreview, WorkshopScene } from './LabViewport';
import { useI18n } from './i18n';
import { Sheet } from './Sheet';
import { Button, Card, Chip, Glyph, Heading, Txt, styles, useColors } from './kit';
import { partPhoto } from './partMedia';

type Flight = { asset: AssetId; target: SlotId; fraction: number };
type Feedback = { tone: 'green' | 'warn' | 'error'; title: string; body: string };

export function WorkshopStep({ build, step, save, onWorking, next, hasNext }: {
  build: Build; step: StepId; save(build: Build): Promise<void>;
  onWorking(busy: boolean): void; next(): void; hasNext: boolean;
}) {
  const c = useColors();
  const { t, locale, stepTitle } = useI18n();
  const router = useRouter();
  const [picked, setPicked] = useState(false);
  const [selected, setSelected] = useState<SlotId>();
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>();
  const [flight, setFlight] = useState<Flight>();
  const [busy, setBusy] = useState(false);
  const [inspectedAsset, setInspectedAsset] = useState<AssetId | null>(null);
  const moving = useRef(false);
  const mounted = useRef(true);
  const reduced = useRef(false);
  const frame = useRef<number | null>(null);
  // Reset per step instead of remounting, so the 3D scene keeps its loaded models between steps
  const [shownStep, setShownStep] = useState(step);
  if (shownStep !== step) {
    setShownStep(step);
    setPicked(false);
    setSelected(undefined);
    setShowHint(false);
    setFeedback(undefined);
    setFlight(undefined);
    setInspectedAsset(null);
  }
  useEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
  }, [step]);
  const lesson = assemblyLesson(step, build.selection, locale);
  const done = build.completed.includes(step);
  const choices = availableTargets(lesson);
  const placed = build.completed.map((stepId) => assemblyLesson(stepId, build.selection, locale));
  useEffect(() => {
    mounted.current = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((value) => { reduced.current = value; }, () => {});
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', (value) => { reduced.current = value; });
    return () => {
      mounted.current = false;
      listener.remove();
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    };
  }, []);

  function animate(asset: AssetId, target: SlotId) {
    if (reduced.current) return;
    let begin: number | undefined;
    setFlight({ asset, target, fraction: 0 });
    function tick(time: number) {
      if (!mounted.current) return;
      begin ??= time;
      const progress = Math.min(1, (time - begin) / 440);
      setFlight(progress < 1 ? { asset, target, fraction: 1 - (1 - progress) ** 2 } : undefined);
      frame.current = progress < 1 ? requestAnimationFrame(tick) : null;
    }
    frame.current = requestAnimationFrame(tick);
  }

  async function put(target: SlotId) {
    if (done || moving.current) return;
    if (!picked) {
      setFeedback({ tone: 'warn', title: t('workshop.pickFirstTitle'), body: t('workshop.pickFirstBody') });
      return;
    }
    setSelected(target);
    const result = place(build, step, target, locale);
    if (!result.ok) {
      setFeedback({ tone: 'warn', title: t('workshop.wrongSlotTitle'), body: result.message });
      setShowHint(true);
      return;
    }
    moving.current = true;
    setBusy(true);
    onWorking(true);
    setShowHint(false);
    setFeedback(undefined);
    try {
      await save(result.build);
      if (!mounted.current) return;
      animate(lesson.asset, target);
      setFeedback({ tone: 'green', title: t('workshop.placedTitle'), body: result.message });
    } catch {
      if (mounted.current) setFeedback({ tone: 'error', title: t('workshop.saveFailedTitle'), body: t('workshop.saveFailedSlot') });
    } finally {
      moving.current = false;
      if (mounted.current) { setBusy(false); onWorking(false); }
    }
  }

  function choose() {
    setPicked(true);
    setSelected(undefined);
    setFeedback(undefined);
  }

  async function handleDrop(draggedAsset: AssetId, target: SlotId | null) {
    if (done || moving.current) return;
    const result = tryDropAsset(build, step, draggedAsset, target, locale);
    if (!result.ok) {
      if (target) setSelected(target);
      setShowHint(true);
      setFeedback({
        tone: 'warn',
        title:
          result.reason === 'wrong_part'
            ? t('workshop.wrongPartTitle')
            : result.reason === 'missed'
              ? t('workshop.missedTitle')
              : t('workshop.wrongDropTitle'),
        body: result.message,
      });
      return;
    }
    setPicked(true);
    if (target) setSelected(target);
    moving.current = true;
    setBusy(true);
    onWorking(true);
    setShowHint(false);
    setFeedback(undefined);
    try {
      await save(result.build);
      if (!mounted.current) return;
      if (target) animate(lesson.asset, target);
      setFeedback({ tone: 'green', title: t('workshop.placedTitle'), body: result.message });
    } catch {
      if (mounted.current) setFeedback({ tone: 'error', title: t('workshop.saveFailedTitle'), body: t('workshop.saveFailedDrop') });
    } finally {
      moving.current = false;
      if (mounted.current) { setBusy(false); onWorking(false); }
    }
  }

  const inspectedInfo = inspectedAsset ? inspectDeskPart(inspectedAsset, build.selection, locale) : null;
  const inspectedPhoto = inspectedInfo?.part ? partPhoto(inspectedInfo.part) : null;

  return <Card style={styles.group}>
    <Heading title={stepTitle(step)} action={<Chip tone={done ? 'green' : 'neutral'}>{done ? t('workshop.installedChip') : step}</Chip>} />
    <Txt kind="muted">{lesson.caption}</Txt>
    <WorkshopScene focus={lesson.focus} currentAsset={lesson.asset} placed={placed} flight={flight}
      choices={done ? [] : choices} selected={selected} correct={done}
      highlighted={showHint ? lesson.target : undefined} selection={build.selection}
      onTarget={(target) => { void put(target); }}
      onInspectPart={(asset) => setInspectedAsset(asset)}
      onDropPart={(asset, target) => { void handleDrop(asset, target); }} />

    {!done && <Pressable accessibilityRole="button" accessibilityLabel={t('workshop.pickPartA11y')}
      accessibilityState={{ selected: picked }} onPress={choose}
      style={({ pressed }) => [styles.action, { backgroundColor: c.soft, borderColor: picked ? c.primary : c.line, opacity: pressed ? .78 : 1 }]}>
      <View style={{ width: 87, height: 55, borderRadius: 9, backgroundColor: c.hero, overflow: 'hidden' }}><AssetPreview asset={lesson.asset} /></View>
      <View style={styles.flex}><Txt kind="button">{lesson.name}</Txt><Txt kind="small">{picked ? t('workshop.holding') : t('workshop.tapToHold')}</Txt></View>
      <Glyph name={picked ? 'check-circle' : 'hand-pointing-right'} color={c.primary} size={20} />
    </Pressable>}

    {feedback && <View accessibilityLiveRegion="polite" style={{ borderRadius: 12, padding: 12, gap: 5,
      backgroundColor: feedback.tone === 'green' ? c.soft : feedback.tone === 'warn' ? c.warnBg : c.errorBg }}>
      <Txt kind="button" color={feedback.tone === 'green' ? c.primary : feedback.tone === 'warn' ? c.warn : c.error}>{feedback.title}</Txt>
      <Txt>{feedback.body}</Txt>
    </View>}

    {!done && <View style={styles.stack}>
      <View style={styles.spread}><Txt kind="button">{t('workshop.orPickButtons')}</Txt>
        <Pressable accessibilityRole="button" accessibilityLabel={t('workshop.hintA11y')} onPress={() => {
          setShowHint(true);
          setFeedback({ tone: 'warn', title: t('workshop.hintTitle'), body: lesson.hint });
        }} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 }}><Txt kind="small" color={c.primary}>{t('workshop.hint')}</Txt></Pressable>
      </View>
      <View style={styles.wrap}>{choices.map((target) => <Button key={target} label={slotText(target, locale).label}
        secondary disabled={busy} onPress={() => { void put(target); }} />)}</View>
    </View>}
    {done && <Button label={hasNext ? t('workshop.nextStep') : t('workshop.viewBuilt')} icon="arrow-right"
      disabled={Boolean(flight)} onPress={next} />}
    <Pressable accessibilityRole="link" onPress={() => router.push({ pathname: '/guides', params: { guide: lesson.manual } })}
      style={{ minHeight: 44, justifyContent: 'center' }}><Txt kind="small" color={c.primary}>{t('workshop.relatedGuide')}</Txt></Pressable>
    {inspectedInfo && (
      <Sheet title={inspectedInfo.name} close={() => setInspectedAsset(null)}>
        <View style={styles.wrap}>
          <Chip tone="green">{inspectedInfo.categoryLabel}</Chip>
          <Chip tone="neutral">{`${inspectedInfo.stepId} · ${inspectedInfo.targetLabel}`}</Chip>
        </View>
        {inspectedPhoto && (
          <Image
            source={inspectedPhoto.source}
            accessibilityLabel={inspectedPhoto.label}
            resizeMode="contain"
            style={{ width: '100%', height: 170, backgroundColor: c.soft, borderRadius: 12 }}
          />
        )}
        <Txt>{inspectedInfo.summary}</Txt>
        {inspectedInfo.specs.length > 0 && (
          <Card>
            <Txt kind="heading">{t('workshop.specsTitle')}</Txt>
            {inspectedInfo.specs.map((item) => (
              <View style={styles.spread} key={item.label}>
                <Txt kind="muted">{item.label}</Txt>
                <Txt kind="button">{item.value}</Txt>
              </View>
            ))}
          </Card>
        )}
        <View style={{ backgroundColor: c.soft, borderRadius: 12, padding: 12, gap: 4 }}>
          <Txt kind="button" color={c.primary}>{t('workshop.installLocation')}</Txt>
          <Txt>{t('workshop.installInto', { target: inspectedInfo.targetLabel, step: inspectedInfo.stepTitle })}</Txt>
        </View>
        {inspectedInfo.asset === lesson.asset && !done ? (
          <Button
            label={t('workshop.holdThis')}
            icon="hand-pointing-right"
            onPress={() => {
              choose();
              setInspectedAsset(null);
            }}
          />
        ) : (
          <Button label={t('workshop.close')} secondary onPress={() => setInspectedAsset(null)} />
        )}
      </Sheet>
    )}
  </Card>;
}
