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
    return () => {
      pending.current?.abort();
      pending.current = null;
    };
  }, [key, conflict.ruleId]);

  async function ask(mode: TutorMode) {
    const fallback: Answer = {
      explanation: detailedExplanation(conflict, selection, mode),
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
        body: JSON.stringify({ catalogVersion, mode, locale: 'vi', ruleId: conflict.ruleId, selection }),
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
        label="Giải thích bằng AI"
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
              {busy === item.mode ? 'Đang hỏi...' : item.label}
            </Txt>
          </Pressable>
        ))}
      </View>

      {answer && (
        <Card style={{ backgroundColor: c.infoSoft, borderColor: c.info }}>
          <View style={styles.spread}>
            <View style={styles.row}>
              <Glyph name="robot-outline" color={c.info} size={20} />
              <Chip tone="info">{answer.source === 'ai' ? 'AI Tutor' : 'AI Trợ giảng tại thiết bị'}</Chip>
            </View>
            <Txt kind="caption" color={c.muted}>
              {answer.mode === 'consequence'
                ? 'Rủi ro phần cứng'
                : answer.mode === 'board_alt'
                  ? 'Phương án đổi main'
                  : answer.mode === 'hint'
                    ? 'Gợi ý'
                    : 'Phân tích chi tiết'}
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
  const candidates = suggestions(selection, conflict);
  const boardCandidate = boardSuggestions(selection, conflict)[0];

  return (
    <Card style={{ borderColor: c.error, borderWidth: 1.5, gap: 12 }}>
      <Chip tone="error">{`Xung đột ${conflict.ruleId}`}</Chip>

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
            {`hỗ trợ ${conflict.accepted.join('/')}`}
          </Txt>
        </View>
      </View>

      <Txt kind="small" style={{ color: c.ink, lineHeight: 20 }}>
        {conflict.message}
      </Txt>

      {candidates.length > 0 && onReplace && (
        <View style={styles.stack}>
          {candidates.slice(0, 2).map((candidate, idx) => (
            <Button
              key={candidate.id}
              label={`Thay bằng ${candidate.name}`}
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
          label={`Hoặc đổi bo mạch sang ${boardCandidate.name}`}
          onPress={() => onReplaceBoard(boardCandidate.id)}
        />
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
    return () => {
      pending.current?.abort();
      pending.current = null;
    };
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
            AI đánh giá cấu hình
          </Txt>
        </View>
        {summary ? (
          <Chip tone="info">{summary.source === 'ai' ? 'AI Tutor' : 'Tại thiết bị'}</Chip>
        ) : null}
      </View>
      <Txt kind="small" style={{ color: c.ink, lineHeight: 20 }}>
        Nhận xét cân bằng hiệu năng, nguồn và khả năng nâng cấp. Chỉ là gợi ý — kết quả kiểm tra tương thích vẫn do quy tắc cục bộ quyết định.
      </Txt>
      <Button
        label={summary ? 'Phân tích lại cấu hình bằng AI' : 'Phân tích cấu hình bằng AI'}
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
