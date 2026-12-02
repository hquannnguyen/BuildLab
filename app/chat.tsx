import { useRouter } from 'expo-router';
import type { Href } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useProgress } from '../src/data/progress';
import { catalogVersion } from '../src/domain/catalog';
import { answerChatOffline, defaultQuickPrompts } from '../src/domain/chatbot';
import type { ChatAction, ChatReply } from '../src/domain/chatbot';
import { canAssemble } from '../src/domain/learning';
import { Button, Card, Chip, Glyph, IconButton, Txt, styles, useColors } from '../src/ui/kit';

type ChatMessage = {
  id: string;
  role: 'user' | 'bot';
  text: string;
  source?: 'local' | 'ai';
  topic?: string;
  suggestions?: string[];
  actions?: ChatAction[];
};

function navigateAction(router: ReturnType<typeof useRouter>, action: ChatAction) {
  if (action.params) {
    router.push({ pathname: action.pathname, params: action.params } as Href);
    return;
  }
  router.push(action.pathname as Href);
}

export default function ChatbotScreen() {
  const c = useColors();
  const router = useRouter();
  const { state } = useProgress();
  const activeBuild = state.builds.find((b) => b.id === state.activeId);

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const welcome = answerChatOffline('xin chao', { activeBuild, attempts: state.attempts });
    return [
      {
        id: 'welcome',
        role: 'bot',
        text: welcome.text,
        source: welcome.source,
        topic: welcome.topic,
        suggestions: welcome.suggestions,
        actions: welcome.actions,
      },
    ];
  });
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);

  const scrollRef = useRef<ScrollView | null>(null);
  const pendingRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      pendingRef.current?.abort();
      pendingRef.current = null;
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 60);
    return () => clearTimeout(timer);
  }, [messages.length, busy]);

  function resetConversation() {
    pendingRef.current?.abort();
    pendingRef.current = null;
    setBusy(false);
    const welcome = answerChatOffline('xin chao', { activeBuild, attempts: state.attempts });
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        role: 'bot',
        text: welcome.text,
        source: welcome.source,
        topic: welcome.topic,
        suggestions: welcome.suggestions,
        actions: welcome.actions,
      },
    ]);
  }

  async function sendQuestion(rawText?: string) {
    const question = (rawText ?? input).trim();
    if (!question || busy) return;
    if (!rawText) setInput('');

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role: 'user',
      text: question,
    };
    setMessages((prev) => [...prev, userMsg]);

    const offlineReply = answerChatOffline(question, { activeBuild, attempts: state.attempts });
    const endpoint = process.env.EXPO_PUBLIC_TUTOR_URL?.trim().replace(/\/$/, '');

    if (!endpoint) {
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          role: 'bot',
          ...offlineReply,
        },
      ]);
      return;
    }

    pendingRef.current?.abort();
    const controller = new AbortController();
    pendingRef.current = controller;
    const timeout = setTimeout(() => controller.abort(), 6500);
    setBusy(true);

    let finalReply: ChatReply = offlineReply;
    try {
      const response = await fetch(`${endpoint}/v1/tutor/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          catalogVersion,
          locale: 'vi',
          message: question,
          selection: activeBuild?.selection,
        }),
      });
      if (response.ok) {
        const data = (await response.json()) as Partial<ChatReply>;
        if (typeof data.text === 'string' && data.text.trim()) {
          finalReply = {
            text: data.text.trim(),
            source: data.source === 'ai' ? 'ai' : 'local',
            topic: typeof data.topic === 'string' && data.topic ? data.topic : offlineReply.topic,
            suggestions: Array.isArray(data.suggestions) && data.suggestions.length
              ? data.suggestions.filter((s): s is string => typeof s === 'string')
              : offlineReply.suggestions,
            actions: Array.isArray(data.actions) ? (data.actions as ChatAction[]) : offlineReply.actions,
          };
        }
      }
    } catch {
      finalReply = offlineReply;
    } finally {
      clearTimeout(timeout);
      if (pendingRef.current === controller) pendingRef.current = null;
    }

    if (!mountedRef.current) return;
    setBusy(false);
    setMessages((prev) => [
      ...prev,
      {
        id: `b-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'bot',
        ...finalReply,
      },
    ]);
  }

  const latestBot = [...messages].reverse().find((m) => m.role === 'bot');
  const quickChips = latestBot?.suggestions?.length ? latestBot.suggestions : [...defaultQuickPrompts.slice(0, 4)];

  return (
    <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={{ flex: 1, backgroundColor: c.bg }}>
      <KeyboardAvoidingView
        style={{ flex: 1, alignItems: 'center' }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Fixed Header */}
        <View
          style={{
            width: '100%',
            maxWidth: 660,
            paddingHorizontal: 19,
            paddingTop: 12,
            paddingBottom: 10,
            borderBottomWidth: 1,
            borderBottomColor: c.line,
            gap: 10,
          }}
        >
          <View style={styles.header}>
            <IconButton
              icon="arrow-left"
              label="Quay lại"
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            />
            <View style={styles.flex}>
              <Txt kind="heading">Trợ giảng Hỏi–Đáp AI</Txt>
              <Txt kind="small">Giải đáp linh kiện, lỗi C01–C03 & Bài 3/4 ngay cả khi offline</Txt>
            </View>
            <IconButton icon="refresh" label="Làm mới hội thoại" onPress={resetConversation} />
          </View>

          {activeBuild ? (
            <View
              style={[
                styles.spread,
                {
                  backgroundColor: c.soft,
                  borderRadius: 11,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderWidth: 1,
                  borderColor: c.line,
                },
              ]}
            >
              <View style={[styles.row, { flex: 1 }]}>
                <Glyph name="desktop-tower" color={c.primary} size={18} />
                <Txt kind="small" style={{ flexShrink: 1 }}>
                  Ngữ cảnh: <Txt kind="small" color={c.primary} style={{ fontWeight: '800' }}>{activeBuild.name}</Txt>
                  {' · '}
                  {canAssemble(activeBuild.selection) ? `Đạt 3/3 (${activeBuild.completed.length}/7 bước)` : 'Đang kiểm tra lỗi'}
                </Txt>
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  void sendQuestion('Cấu hình hiện tại của tôi ổn chưa?');
                }}
              >
                <Txt kind="small" color={c.primary} style={{ fontWeight: '800' }}>
                  Phân tích nhanh
                </Txt>
              </Pressable>
            </View>
          ) : null}
        </View>

        {/* Scrollable Chat Thread */}
        <ScrollView
          ref={scrollRef}
          keyboardShouldPersistTaps="handled"
          style={{ width: '100%', flex: 1 }}
          contentContainerStyle={{
            alignItems: 'center',
            paddingHorizontal: 19,
            paddingVertical: 14,
          }}
        >
          <View style={{ width: '100%', maxWidth: 660, gap: 12 }}>
            {messages.map((msg) => {
              if (msg.role === 'user') {
                return (
                  <View
                    key={msg.id}
                    style={{
                      alignSelf: 'flex-end',
                      maxWidth: '86%',
                      backgroundColor: c.primary,
                      borderRadius: 15,
                      borderBottomRightRadius: 4,
                      paddingHorizontal: 14,
                      paddingVertical: 10,
                    }}
                  >
                    <Txt color={c.primaryText}>{msg.text}</Txt>
                  </View>
                );
              }

              return (
                <Card
                  key={msg.id}
                  style={{
                    alignSelf: 'flex-start',
                    width: '100%',
                    backgroundColor: c.surface,
                    borderColor: c.line,
                    gap: 9,
                  }}
                >
                  <View style={styles.spread}>
                    <View style={styles.row}>
                      <Glyph name="robot-outline" color={c.primary} size={19} />
                      <Chip tone="green">
                        {msg.source === 'ai' ? 'AI Server' : 'Trợ giảng cục bộ'}
                      </Chip>
                    </View>
                    {msg.topic ? (
                      <Txt kind="small" color={c.muted} style={{ flexShrink: 1, textAlign: 'right' }}>
                        {msg.topic}
                      </Txt>
                    ) : null}
                  </View>

                  <Txt>{msg.text}</Txt>

                  {msg.actions && msg.actions.length > 0 ? (
                    <View style={styles.wrap}>
                      {msg.actions.map((act) => (
                        <Button
                          key={`${msg.id}-${act.label}`}
                          label={act.label}
                          icon="arrow-right"
                          secondary
                          onPress={() => navigateAction(router, act)}
                        />
                      ))}
                    </View>
                  ) : null}
                </Card>
              );
            })}

            {busy ? (
              <Card style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <ActivityIndicator color={c.primary} />
                <Txt kind="small">Đang tổng hợp câu trả lời...</Txt>
              </Card>
            ) : null}
          </View>
        </ScrollView>

        {/* Bottom Suggested Prompts & Composer */}
        <View
          style={{
            width: '100%',
            maxWidth: 660,
            paddingHorizontal: 19,
            paddingTop: 10,
            paddingBottom: 14,
            borderTopWidth: 1,
            borderTopColor: c.line,
            backgroundColor: c.bg,
            gap: 9,
          }}
        >
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}>
            {quickChips.map((prompt) => (
              <Pressable
                key={prompt}
                accessibilityRole="button"
                onPress={() => {
                  void sendQuestion(prompt);
                }}
                style={({ pressed }) => ({
                  backgroundColor: c.soft,
                  borderWidth: 1,
                  borderColor: c.line,
                  borderRadius: 999,
                  paddingHorizontal: 12,
                  paddingVertical: 7,
                  opacity: pressed ? 0.7 : 1,
                })}
              >
                <Txt kind="small" color={c.primary} style={{ fontWeight: '700' }}>
                  {prompt}
                </Txt>
              </Pressable>
            ))}
          </ScrollView>

          <View style={styles.row}>
            <View
              style={{
                flex: 1,
                backgroundColor: c.surface,
                borderWidth: 1,
                borderColor: c.line,
                borderRadius: 13,
                paddingHorizontal: 13,
                justifyContent: 'center',
              }}
            >
              <TextInput
                accessibilityLabel="Nhập câu hỏi về phần cứng hoặc lắp ráp PC"
                placeholder="Hỏi về linh kiện, lỗi C01–C03, Bài 3/4..."
                placeholderTextColor={c.muted}
                value={input}
                onChangeText={setInput}
                returnKeyType="send"
                onSubmitEditing={() => {
                  void sendQuestion();
                }}
                style={{ minHeight: 46, color: c.ink, fontSize: 15 }}
              />
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Gửi câu hỏi"
              disabled={!input.trim() || busy}
              onPress={() => {
                void sendQuestion();
              }}
              style={({ pressed }) => ({
                width: 48,
                height: 48,
                borderRadius: 13,
                backgroundColor: c.primary,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: !input.trim() || busy ? 0.4 : pressed ? 0.78 : 1,
              })}
            >
              <Glyph name="send" color={c.primaryText} size={20} />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
