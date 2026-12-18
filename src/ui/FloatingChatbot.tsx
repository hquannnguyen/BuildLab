import { usePathname, useRouter } from 'expo-router';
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
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useProgress } from '../data/progress';
import { catalogVersion } from '../domain/catalog';
import { answerChatOffline, quickPromptsForLocale } from '../domain/chatbot';
import type { ChatAction, ChatReply } from '../domain/chatbot';
import { canAssemble, evaluate } from '../domain/learning';
import { useI18n } from './i18n';
import { Button, Card, Chip, Glyph, Txt, styles, useColors } from './kit';

export type ChatMessage = {
  id: string;
  role: 'user' | 'bot';
  text: string;
  source?: 'local' | 'ai';
  topic?: string;
  suggestions?: string[];
  actions?: ChatAction[];
};

const TAB_ROUTES = new Set(['/', '/catalog', '/builds', '/learn', '/practice']);

function navigateAction(router: ReturnType<typeof useRouter>, action: ChatAction) {
  if (action.params) {
    router.push({ pathname: action.pathname, params: action.params } as Href);
    return;
  }
  router.push(action.pathname as Href);
}

export function ChatbotPanel({
  onClose,
  compact = false,
}: {
  onClose?: () => void;
  compact?: boolean;
}) {
  const c = useColors();
  const router = useRouter();
  const { state } = useProgress();
  const { locale, t } = useI18n();
  const activeBuild = state.builds.find((b) => b.id === state.activeId);

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const welcome = answerChatOffline('xin chao', { activeBuild, attempts: state.attempts, locale });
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
    setMessages((prev) => {
      if (prev.length !== 1 || !prev[0]?.id.startsWith('welcome')) return prev;
      const welcome = answerChatOffline('xin chao', { activeBuild, attempts: state.attempts, locale });
      return [
        {
          ...prev[0],
          text: welcome.text,
          source: welcome.source,
          topic: welcome.topic,
          suggestions: welcome.suggestions,
          actions: welcome.actions,
        },
      ];
    });
  }, [locale, activeBuild, state.attempts]);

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
    const welcome = answerChatOffline('xin chao', { activeBuild, attempts: state.attempts, locale });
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

    const offlineReply = answerChatOffline(question, { activeBuild, attempts: state.attempts, locale });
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
          locale,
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
  const quickChips = latestBot?.suggestions?.length ? latestBot.suggestions : [...quickPromptsForLocale(locale).slice(0, 4)];

  return (
    <View style={{ flex: 1, backgroundColor: c.surface }}>
      {/* Chat Window Header */}
      <View
        style={{
          paddingHorizontal: compact ? 14 : 19,
          paddingVertical: compact ? 11 : 12,
          backgroundColor: c.primary,
          gap: 8,
        }}
      >
        <View style={styles.spread}>
          <View style={[styles.row, { flex: 1 }]}>
            <View
              style={{
                width: 34,
                height: 34,
                borderRadius: 17,
                backgroundColor: 'rgba(255,255,255,0.16)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Glyph name="robot-outline" color={c.primaryText} size={20} />
            </View>
            <View style={styles.flex}>
              <Txt kind="button" color={c.primaryText}>
                {t('chat.title')}
              </Txt>
              <Txt kind="small" color="rgba(255,255,255,0.82)" style={{ fontSize: 12 }}>
                {t('chat.subtitle')}
              </Txt>
            </View>
          </View>
          <View style={styles.row}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('chat.refreshA11y')}
              onPress={resetConversation}
              style={({ pressed }) => ({
                width: 34,
                height: 34,
                borderRadius: 10,
                backgroundColor: 'rgba(255,255,255,0.14)',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <Glyph name="refresh" color={c.primaryText} size={18} />
            </Pressable>
            {onClose ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('chat.closeA11y')}
                onPress={onClose}
                style={({ pressed }) => ({
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  backgroundColor: 'rgba(255,255,255,0.14)',
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: pressed ? 0.7 : 1,
                })}
              >
                <Glyph name="close" color={c.primaryText} size={18} />
              </Pressable>
            ) : null}
          </View>
        </View>

        {activeBuild ? (
          <View
            style={[
              styles.spread,
              {
                backgroundColor: 'rgba(255,255,255,0.12)',
                borderRadius: 10,
                paddingHorizontal: 10,
                paddingVertical: 6,
              },
            ]}
          >
            <Txt kind="small" color={c.primaryText} style={{ fontSize: 12, flexShrink: 1 }}>
              {activeBuild.name} ·{' '}
              {canAssemble(activeBuild.selection)
                ? t('chat.readyShort', { n: evaluate(activeBuild.selection).length, done: activeBuild.completed.length })
                : t('chat.checkingShort')}
            </Txt>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                void sendQuestion(t('chat.checkNowQuestion'));
              }}
            >
              <Txt kind="small" color={c.accent} style={{ fontWeight: '800', fontSize: 12 }}>
                {t('chat.checkNow')}
              </Txt>
            </Pressable>
          </View>
        ) : null}
      </View>

      {/* Scrollable Messages */}
      <ScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps="handled"
        style={{ flex: 1, backgroundColor: c.bg }}
        contentContainerStyle={{ padding: compact ? 12 : 16, gap: 10 }}
      >
        {messages.map((msg) => {
          if (msg.role === 'user') {
            return (
              <View
                key={msg.id}
                style={{
                  alignSelf: 'flex-end',
                  maxWidth: '85%',
                  backgroundColor: c.primary,
                  borderRadius: 14,
                  borderBottomRightRadius: 4,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                }}
              >
                <Txt kind={compact ? 'small' : 'body'} color={c.primaryText} style={compact ? { fontSize: 14, lineHeight: 20 } : undefined}>
                  {msg.text}
                </Txt>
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
                padding: compact ? 12 : 15,
                gap: 8,
              }}
            >
              <View style={styles.spread}>
                <Chip tone="green">{msg.source === 'ai' ? t('chat.aiSource') : t('chat.localSource')}</Chip>
                {msg.topic ? (
                  <Txt kind="small" color={c.muted} style={{ flexShrink: 1, textAlign: 'right', fontSize: 12 }}>
                    {msg.topic}
                  </Txt>
                ) : null}
              </View>

              <Txt kind={compact ? 'small' : 'body'} style={compact ? { fontSize: 14, lineHeight: 20, color: c.ink } : undefined}>
                {msg.text}
              </Txt>

              {msg.actions && msg.actions.length > 0 ? (
                <View style={styles.wrap}>
                  {msg.actions.map((act) => (
                    <Button
                      key={`${msg.id}-${act.label}`}
                      label={act.label}
                      icon="arrow-right"
                      secondary
                      onPress={() => {
                        onClose?.();
                        navigateAction(router, act);
                      }}
                    />
                  ))}
                </View>
              ) : null}
            </Card>
          );
        })}

        {busy ? (
          <Card style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10 }}>
            <ActivityIndicator color={c.primary} />
            <Txt kind="small">{t('chat.thinking')}</Txt>
          </Card>
        ) : null}
      </ScrollView>

      {/* Bottom Quick Chips & Composer */}
      <View
        style={{
          paddingHorizontal: compact ? 11 : 16,
          paddingTop: 8,
          paddingBottom: compact ? 11 : 14,
          borderTopWidth: 1,
          borderTopColor: c.line,
          backgroundColor: c.surface,
          gap: 8,
        }}
      >
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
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
                paddingHorizontal: 10,
                paddingVertical: 5,
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <Txt kind="small" color={c.primary} style={{ fontWeight: '700', fontSize: 12 }}>
                {prompt}
              </Txt>
            </Pressable>
          ))}
        </ScrollView>

        <View style={[styles.row, { gap: 8 }]}>
          <View
            style={{
              flex: 1,
              backgroundColor: c.bg,
              borderWidth: 1,
              borderColor: c.line,
              borderRadius: 12,
              paddingHorizontal: 11,
              justifyContent: 'center',
            }}
          >
            <TextInput
              accessibilityLabel={t('chat.inputA11y')}
              placeholder={t('chat.placeholder')}
              placeholderTextColor={c.muted}
              value={input}
              onChangeText={setInput}
              returnKeyType="send"
              onSubmitEditing={() => {
                void sendQuestion();
              }}
              style={{ minHeight: 42, color: c.ink, fontSize: 14 }}
            />
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('chat.sendA11y')}
            disabled={!input.trim() || busy}
            onPress={() => {
              void sendQuestion();
            }}
            style={({ pressed }) => ({
              width: 42,
              height: 42,
              borderRadius: 12,
              backgroundColor: c.primary,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: !input.trim() || busy ? 0.4 : pressed ? 0.78 : 1,
            })}
          >
            <Glyph name="send" color={c.primaryText} size={18} />
          </Pressable>
        </View>
        <Txt kind="caption" color={c.muted} style={{ textAlign: 'center', fontSize: 11 }}>
          {t('chat.footerNote')}
        </Txt>
      </View>
    </View>
  );
}

export function FloatingChatbot() {
  const c = useColors();
  const { t } = useI18n();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [open, setOpen] = useState(false);

  // If the user explicitly opened /chat route directly, avoid showing duplicate widget
  if (pathname === '/chat') return null;

  const isTabRoute = TAB_ROUTES.has(pathname);
  const bottomOffset = insets.bottom + (isTabRoute ? 72 : 18);
  const rightOffset = Math.max(insets.right, 16);

  const popupWidth = Math.min(392, Math.max(280, width - rightOffset - 16));
  const maxPopupHeight = Math.max(340, height - insets.top - bottomOffset - 68);
  const popupHeight = Math.min(540, maxPopupHeight);

  const shadowStyle = Platform.select({
    web: { boxShadow: '0px 10px 30px rgba(10, 32, 22, 0.24)' } as object,
    default: {
      shadowColor: '#0B2419',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.24,
      shadowRadius: 14,
      elevation: 10,
    },
  });

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        zIndex: 999,
      }}
    >
      {open ? (
        <KeyboardAvoidingView
          pointerEvents="box-none"
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{
            position: 'absolute',
            right: rightOffset,
            bottom: bottomOffset + 64,
            width: popupWidth,
            height: popupHeight,
            borderRadius: 18,
            borderWidth: 1,
            borderColor: c.line,
            overflow: 'hidden',
            backgroundColor: c.surface,
            ...shadowStyle,
          }}
        >
          <ChatbotPanel compact onClose={() => setOpen(false)} />
        </KeyboardAvoidingView>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={open ? t('chat.closeLabel') : t('chat.openLabel')}
        onPress={() => setOpen((prev) => !prev)}
        style={({ pressed }) => ({
          position: 'absolute',
          right: rightOffset,
          bottom: bottomOffset,
          width: 48,
          height: 48,
          borderRadius: 24,
          backgroundColor: c.primary,
          borderWidth: 2,
          borderColor: c.surface,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: pressed ? 0.82 : 1,
          ...shadowStyle,
        })}
      >
        <Glyph name={open ? 'close' : 'robot-outline'} color={c.primaryText} size={26} />
      </Pressable>
    </View>
  );
}
