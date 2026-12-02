import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { catalogVersion, selectionKey } from '../domain/catalog';
import type { Selection } from '../domain/catalog';
import {
  boardSuggestions,
  detailedExplanation,
  suggestions,
  summarizeBuildAi,
} from '../domain/learning';
import type { Conflict, TutorMode } from '../domain/learning';
import { Button, Card, Chip, Glyph, Txt, styles, useColors } from './kit';

type Answer = { explanation: string; source: 'ai' | 'local'; mode: TutorMode };

const followUps: { mode: TutorMode; label: string }[] = [
  { mode: 'consequence', label: 'Cố lắp sẽ bị gì?' },
  { mode: 'board_alt', label: 'Đổi bo mạch nào?' },
  { mode: 'hint', label: 'Xin gợi ý' },
];

export function Tutor({ selection, conflict }: { selection: Selection; conflict: Conflict }) {
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [busy, setBusy] = useState<TutorMode | null>(null);
  const pending = useRef<AbortController | null>(null);
  const key = selectionKey(selection);
  const c = useColors();

  useEffect(() => {
    setAnswer(null);
    setBusy(null);
    return () => { pending.current?.abort(); pending.current = null; };
  }, [key, conflict.ruleId]);

  async function ask(mode: TutorMode) {
    const fallback: Answer = {
      explanation: detailedExplanation(conflict, selection, mode),
      source: 'local',
      mode,
    };
    const endpoint = process.env.EXPO_PUBLIC_TUTOR_URL?.trim().replace(/\/$/, '');
    if (!endpoint) { setAnswer(fallback); return; }
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    const timeout = setTimeout(() => controller.abort(), 6500);
    setBusy(mode);
    setAnswer(null);
    try {
      const response = await fetch(`${endpoint}/v1/tutor/explanations`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: controller.signal,
        body: JSON.stringify({ catalogVersion, mode, locale: 'vi', ruleId: conflict.ruleId, selection }),
      });
      if (!response.ok) throw new Error('Tutor unavailable');
      const result = await response.json() as Partial<Answer> & { ruleId?: string };
      if (result.ruleId !== conflict.ruleId || typeof result.explanation !== 'string' || !result.explanation.trim()
        || result.explanation.length > 1800 || (result.source !== 'ai' && result.source !== 'local')) {
        throw new Error('Invalid explanation');
      }
      if (pending.current === controller) setAnswer({ explanation: result.explanation, source: result.source, mode });
    } catch {
      if (pending.current === controller) setAnswer(fallback);
    } finally {
      clearTimeout(timeout);
      if (pending.current === controller) { pending.current = null; setBusy(null); }
    }
  }

  return (
    <View style={styles.stack}>
      <View style={styles.wrap}>
        <Button
          label="Giải thích bằng AI"
          icon="creation"
          secondary
          busy={busy === 'explain'}
          disabled={Boolean(busy && busy !== 'explain')}
          onPress={() => { void ask('explain'); }}
        />
        {followUps.map((item) => (
          <Button
            key={item.mode}
            label={item.label}
            secondary
            busy={busy === item.mode}
            disabled={Boolean(busy && busy !== item.mode)}
            onPress={() => { void ask(item.mode); }}
          />
        ))}
      </View>

      {answer && (
        <Card style={{ backgroundColor: c.soft, borderColor: c.primary }}>
          <View style={styles.spread}>
            <View style={styles.row}>
              <Glyph name="robot-outline" color={c.primary} size={20} />
              <Chip tone="green">
                {answer.source === 'ai' ? 'AI Tutor' : 'AI Trợ giảng tại thiết bị'}
              </Chip>
            </View>
            <Txt kind="small" color={c.muted}>
              {answer.mode === 'consequence'
                ? 'Rủi ro phần cứng'
                : answer.mode === 'board_alt'
                  ? 'Phương án đổi main'
                  : answer.mode === 'hint'
                    ? 'Gợi ý'
                    : 'Phân tích chi tiết'}
            </Txt>
          </View>
          <Txt>{answer.explanation}</Txt>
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
  const candidates = suggestions(selection, conflict);
  const boardCandidate = boardSuggestions(selection, conflict)[0];

  return (
    <Card style={{ borderColor: c.error, borderWidth: 1 }}>
      <View style={styles.wrap}>
        <Chip tone="error">Xung đột {conflict.ruleId}</Chip>
      </View>
      <Txt kind="heading">{conflict.part.name} và {conflict.board.name}</Txt>
      <Txt>{conflict.message}</Txt>

      {candidates.length > 0 && onReplace && (
        <View style={styles.wrap}>
          {candidates.slice(0, 2).map((candidate, idx) => (
            <Button
              key={candidate.id}
              label={`Thay bằng ${candidate.name}`}
              icon="swap-horizontal"
              secondary={idx > 0}
              onPress={() => onReplace(candidate.id)}
            />
          ))}
        </View>
      )}

      {boardCandidate && onReplaceBoard && (
        <Pressable
          accessibilityRole="button"
          onPress={() => onReplaceBoard(boardCandidate.id)}
          style={({ pressed }) => ({
            paddingHorizontal: 12,
            paddingVertical: 10,
            borderRadius: 11,
            borderWidth: 1,
            borderColor: c.line,
            backgroundColor: c.soft,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            opacity: pressed ? 0.72 : 1,
          })}
        >
          <Glyph name="expansion-card-variant" color={c.primary} size={18} />
          <Txt kind="small" color={c.primary} style={{ fontWeight: '700', flex: 1 }}>
            Hoặc giữ {conflict.part.name} và đổi bo mạch sang {boardCandidate.name}
          </Txt>
        </Pressable>
      )}

      <Tutor selection={selection} conflict={conflict} />
    </Card>
  );
}

export function BuildAiAdvisor({ selection }: { selection: Selection }) {
  const c = useColors();
  const [summary, setSummary] = useState<{ text: string; source: 'ai' | 'local' } | null>(null);
  const [busy, setBusy] = useState(false);
  const pending = useRef<AbortController | null>(null);
  const key = selectionKey(selection);

  useEffect(() => {
    setSummary(null);
    setBusy(false);
    return () => { pending.current?.abort(); pending.current = null; };
  }, [key]);

  async function analyze() {
    const localText = summarizeBuildAi(selection);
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
        body: JSON.stringify({ catalogVersion, locale: 'vi', selection }),
      });
      if (!res.ok) throw new Error('Tutor review unavailable');
      const data = await res.json() as { explanation?: string; source?: 'ai' | 'local' };
      if (!data.explanation || (data.source !== 'ai' && data.source !== 'local')) throw new Error('Invalid review');
      if (pending.current === controller) setSummary({ text: data.explanation, source: data.source });
    } catch {
      if (pending.current === controller) setSummary({ text: localText, source: 'local' });
    } finally {
      clearTimeout(timeout);
      if (pending.current === controller) { pending.current = null; setBusy(false); }
    }
  }

  return (
    <Card style={styles.group}>
      <View style={styles.spread}>
        <View style={styles.row}>
          <Glyph name="creation" color={c.primary} size={20} />
          <Txt kind="heading">AI Đánh giá cấu hình</Txt>
        </View>
        {summary && (
          <Chip tone="green">{summary.source === 'ai' ? 'AI Tutor' : 'Phân tích tại thiết bị'}</Chip>
        )}
      </View>
      <Txt kind="muted">
        Phân tích tổng hợp Socket, RAM, chuẩn lưu trữ, công suất PSU và lưu ý khi lắp đặt thực tế.
      </Txt>
      <Button
        label={summary ? 'Phân tích lại cấu hình' : 'Phân tích cấu hình bằng AI'}
        icon="robot-outline"
        secondary
        busy={busy}
        onPress={() => { void analyze(); }}
      />
      {summary && (
        <View style={{ backgroundColor: c.soft, borderRadius: 12, padding: 12 }}>
          <Txt>{summary.text}</Txt>
        </View>
      )}
    </Card>
  );
}
