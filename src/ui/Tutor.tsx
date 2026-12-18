import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { catalogVersion, selectionKey } from '../domain/catalog';
import type { Selection } from '../domain/catalog';
import {
  boardSuggestions,
  conflictMessage,
  detailedExplanation,
  suggestions,
  summarizeBuildAi,
} from '../domain/learning';
import type { Conflict, TutorMode } from '../domain/learning';
import { useI18n } from './i18n';
import { Button, Card, Chip, Glyph, Txt, styles, useColors } from './kit';

type Answer = { explanation: string; source: 'ai' | 'local'; mode: TutorMode };

export function Tutor({ selection, conflict }: { selection: Selection; conflict: Conflict }) {
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [busy, setBusy] = useState<TutorMode | null>(null);
  const pending = useRef<AbortController | null>(null);
  const key = selectionKey(selection);
  const c = useColors();
  const { t, locale } = useI18n();

  const followUps: { mode: TutorMode; label: string }[] = [
    { mode: 'consequence', label: t('tutor.consequence') },
    { mode: 'board_alt', label: t('tutor.boardAlt') },
    { mode: 'hint', label: t('tutor.hint') },
  ];

  useEffect(() => {
    setAnswer(null);
    setBusy(null);
    return () => {
      pending.current?.abort();
      pending.current = null;
    };
  }, [key, conflict.ruleId]);

  async function ask(mode: TutorMode) {
    const fallback: Answer = {
      explanation: detailedExplanation(conflict, selection, mode, locale),
      source: 'local',
      mode,
    };
    const endpoint = process.env.EXPO_PUBLIC_TUTOR_URL?.trim().replace(/\/$/, '');
    if (!endpoint) {
      setAnswer(fallback);
      return;
    }
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    const timeout = setTimeout(() => controller.abort(), 6500);
    setBusy(mode);
    setAnswer(null);
    try {
      const response = await fetch(`${endpoint}/v1/tutor/explanations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({ catalogVersion, mode, locale, ruleId: conflict.ruleId, selection }),
      });
      if (!response.ok) throw new Error('Tutor unavailable');
      const result = (await response.json()) as Partial<Answer> & { ruleId?: string };
      if (
        result.ruleId !== conflict.ruleId ||
        typeof result.explanation !== 'string' ||
        !result.explanation.trim() ||
        result.explanation.length > 1800 ||
        (result.source !== 'ai' && result.source !== 'local')
      ) {
        throw new Error('Invalid explanation');
      }
      if (pending.current === controller) {
        setAnswer({ explanation: result.explanation, source: result.source, mode });
      }
    } catch {
      if (pending.current === controller) setAnswer(fallback);
    } finally {
      clearTimeout(timeout);
      if (pending.current === controller) {
        pending.current = null;
        setBusy(null);
      }
    }
  }

  return (
    <View style={styles.stack}>
      <Button
        label={t('tutor.explainAi')}
        icon="creation"
        variant="ghost"
        fullWidth
        busy={busy === 'explain'}
        disabled={Boolean(busy && busy !== 'explain')}
        onPress={() => {
          void ask('explain');
        }}
      />

      <View style={styles.wrap}>
        {followUps.map((item) => (
          <Pressable
            key={item.mode}
            accessibilityRole="button"
            disabled={Boolean(busy && busy !== item.mode)}
            onPress={() => {
              void ask(item.mode);
            }}
            style={({ pressed }) => ({
              backgroundColor: c.infoSoft,
              borderRadius: 999,
              paddingHorizontal: 11,
              paddingVertical: 6,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 5,
              opacity: busy && busy !== item.mode ? 0.45 : pressed ? 0.72 : 1,
            })}
          >
            <Glyph name="information-outline" size={14} color={c.info} />
            <Txt kind="caption" color={c.info} style={{ fontWeight: '600' }}>
              {busy === item.mode ? t('tutor.asking') : item.label}
            </Txt>
          </Pressable>
        ))}
      </View>

      {answer && (
        <Card style={{ backgroundColor: c.infoSoft, borderColor: c.info }}>
          <View style={styles.spread}>
            <View style={styles.row}>
              <Glyph name="robot-outline" color={c.info} size={20} />
              <Chip tone="info">{answer.source === 'ai' ? t('tutor.aiSource') : t('tutor.localSource')}</Chip>
            </View>
            <Txt kind="caption" color={c.muted}>
              {answer.mode === 'consequence'
                ? t('tutor.modeConsequence')
                : answer.mode === 'board_alt'
                  ? t('tutor.modeBoardAlt')
                  : answer.mode === 'hint'
                    ? t('tutor.modeHint')
                    : t('tutor.modeExplain')}
            </Txt>
          </View>
          <Txt kind="small" style={{ color: c.ink, lineHeight: 20 }}>
            {answer.explanation}
          </Txt>
        </Card>
      )}
    </View>
  );
}

export function ConflictCard({
  conflict,
  selection,
  onReplace,
  onReplaceBoard,
}: {
  conflict: Conflict;
  selection: Selection;
  onReplace?: (id: string) => void;
  onReplaceBoard?: (boardId: string) => void;
}) {
  const c = useColors();
  const { t, locale } = useI18n();
  const candidates = suggestions(selection, conflict);
  const boardCandidate = boardSuggestions(selection, conflict)[0];

  return (
    <Card style={{ borderColor: c.error, borderWidth: 1.5, gap: 12 }}>
      <Chip tone="error">{t('tutor.conflictChip', { ruleId: conflict.ruleId })}</Chip>

      {/* Side-by-side 2-box comparison */}
      <View style={[styles.row, { alignItems: 'stretch', gap: 8 }]}>
        <View
          style={{
            flex: 1,
            backgroundColor: c.soft,
            borderRadius: 12,
            padding: 11,
            gap: 3,
          }}
        >
          <Txt kind="button" style={{ fontSize: 14, lineHeight: 19 }}>
            {conflict.part.name}
          </Txt>
          <Txt kind="mono" color={c.error}>
            {conflict.observed}
          </Txt>
        </View>

        <View style={{ justifyContent: 'center' }}>
          <Glyph name="swap-horizontal" size={20} color={c.muted} />
        </View>

        <View
          style={{
            flex: 1,
            backgroundColor: c.soft,
            borderRadius: 12,
            padding: 11,
            gap: 3,
          }}
        >
          <Txt kind="button" style={{ fontSize: 14, lineHeight: 19 }}>
            {conflict.board.name}
          </Txt>
          <Txt kind="mono" color={c.primary}>
            {t('tutor.supports', { accepted: conflict.accepted.join('/') })}
          </Txt>
        </View>
      </View>

      <Txt kind="small" style={{ color: c.ink, lineHeight: 20 }}>
        {conflictMessage(conflict, locale)}
      </Txt>

      {candidates.length > 0 && onReplace && (
        <View style={styles.stack}>
          {candidates.slice(0, 2).map((candidate, idx) => (
            <Button
              key={candidate.id}
              label={t('tutor.replaceWith', { name: candidate.name })}
              icon="swap-horizontal"
              variant={idx === 0 ? 'primary' : 'secondary'}
              fullWidth
              onPress={() => onReplace(candidate.id)}
            />
          ))}
        </View>
      )}

      {boardCandidate && onReplaceBoard && (
        <Button
          variant="secondary"
          fullWidth
          label={t('tutor.switchBoard', { name: boardCandidate.name })}
          onPress={() => onReplaceBoard(boardCandidate.id)}
        />
      )}

      <Tutor selection={selection} conflict={conflict} />
    </Card>
  );
}

export function BuildAiAdvisor({ selection }: { selection: Selection }) {
  const c = useColors();
  const { t, locale } = useI18n();
  const [summary, setSummary] = useState<{ text: string; source: 'ai' | 'local' } | null>(null);
  const [busy, setBusy] = useState(false);
  const pending = useRef<AbortController | null>(null);
  const key = selectionKey(selection);

  useEffect(() => {
    setSummary(null);
    setBusy(false);
    return () => {
      pending.current?.abort();
      pending.current = null;
    };
  }, [key]);

  async function analyze() {
    const localText = summarizeBuildAi(selection, locale);
    const endpoint = process.env.EXPO_PUBLIC_TUTOR_URL?.trim().replace(/\/$/, '');
    if (!endpoint) {
      setSummary({ text: localText, source: 'local' });
      return;
    }
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    const timeout = setTimeout(() => controller.abort(), 6500);
    setBusy(true);
    try {
      const res = await fetch(`${endpoint}/v1/tutor/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({ catalogVersion, locale, selection }),
      });
      if (!res.ok) throw new Error('Tutor review unavailable');
      const data = (await res.json()) as { explanation?: string; source?: 'ai' | 'local' };
      if (!data.explanation || (data.source !== 'ai' && data.source !== 'local')) {
        throw new Error('Invalid review');
      }
      if (pending.current === controller) {
        setSummary({ text: data.explanation, source: data.source });
      }
    } catch {
      if (pending.current === controller) setSummary({ text: localText, source: 'local' });
    } finally {
      clearTimeout(timeout);
      if (pending.current === controller) {
        pending.current = null;
        setBusy(false);
      }
    }
  }

  return (
    <Card style={{ backgroundColor: c.infoSoft, borderColor: c.line, gap: 12 }}>
      <View style={styles.spread}>
        <View style={styles.row}>
          <Glyph name="creation" color={c.info} size={20} />
          <Txt kind="heading" style={{ fontSize: 17 }}>
            {t('tutor.advisorTitle')}
          </Txt>
        </View>
        {summary ? (
          <Chip tone="info">{summary.source === 'ai' ? t('tutor.aiSource') : t('tutor.advisorLocal')}</Chip>
        ) : null}
      </View>
      <Txt kind="small" style={{ color: c.ink, lineHeight: 20 }}>
        {t('tutor.advisorDetail')}
      </Txt>
      <Button
        label={summary ? t('tutor.reanalyzeBtn') : t('tutor.analyzeBtn')}
        icon="creation"
        variant="secondary"
        fullWidth
        busy={busy}
        onPress={() => {
          void analyze();
        }}
      />
      {summary ? (
        <View style={{ backgroundColor: c.surface, borderRadius: 12, padding: 12 }}>
          <Txt kind="small" style={{ color: c.ink, lineHeight: 20 }}>
            {summary.text}
          </Txt>
        </View>
      ) : null}
    </Card>
  );
}
