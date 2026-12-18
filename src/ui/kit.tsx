import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useRouter } from 'expo-router';
import type { Href } from 'expo-router';
import type { ComponentProps, PropsWithChildren, ReactNode } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { ScrollViewProps, StyleProp, TextStyle, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { AnyPart } from '../domain/catalog';
import { catalogSpecs } from '../domain/catalog';
import { useProgress } from '../data/progress';
import { useI18n } from './i18n';
import { getTheme } from './theme';
import { partPhoto } from './partMedia';

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

const sansFamily = Platform.OS === 'web' ? 'Be Vietnam Pro, system-ui, -apple-system, sans-serif' : undefined;
const monoFamily =
  Platform.OS === 'web'
    ? 'JetBrains Mono, ui-monospace, monospace'
    : Platform.OS === 'ios'
      ? 'Menlo'
      : 'monospace';

export function useColors() {
  return getTheme(useProgress().state.theme);
}

export function Glyph({ name, size = 22, color }: { name: IconName; size?: number; color?: string }) {
  const colors = useColors();
  return (
    <MaterialCommunityIcons
      name={name}
      size={size}
      color={color ?? colors.ink}
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
    />
  );
}

export function Txt({
  children,
  style,
  kind = 'body',
  color,
}: PropsWithChildren<{
  style?: StyleProp<TextStyle>;
  kind?: keyof typeof textStyles;
  color?: string;
}>) {
  const colors = useColors();
  const isMuted = kind === 'muted' || kind === 'small' || kind === 'caption';
  return (
    <Text
      accessibilityRole={kind === 'display' || kind === 'heading' || kind === 'title' ? 'header' : undefined}
      style={[
        textStyles[kind],
        { color: color ?? (isMuted ? colors.muted : colors.ink) },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

export type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger';

export function Button({
  label,
  onPress,
  icon,
  secondary = false,
  variant,
  fullWidth = false,
  disabled,
  busy,
}: {
  label: string;
  onPress: () => void;
  icon?: IconName;
  secondary?: boolean;
  variant?: ButtonVariant;
  fullWidth?: boolean;
  disabled?: boolean;
  busy?: boolean;
}) {
  const c = useColors();
  const resolved: ButtonVariant = variant ?? (secondary ? 'secondary' : 'primary');

  const bg =
    resolved === 'accent'
      ? c.accent
      : resolved === 'secondary'
        ? c.surface
        : resolved === 'ghost'
          ? 'transparent'
          : resolved === 'danger'
            ? c.errorBg
            : c.primary;

  const text =
    resolved === 'accent'
      ? c.accentText
      : resolved === 'secondary' || resolved === 'ghost'
        ? c.primary
        : resolved === 'danger'
          ? c.error
          : c.primaryText;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || busy, busy }}
      onPress={onPress}
      disabled={disabled || busy}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: bg,
          borderWidth: resolved === 'secondary' ? 1.5 : 0,
          borderColor: resolved === 'secondary' ? c.primary : 'transparent',
          width: fullWidth ? '100%' : undefined,
          maxWidth: '100%',
          opacity: disabled ? 0.42 : pressed ? 0.85 : 1,
          // Always an array: toggling `transform` to undefined crashes React Native's dev-only validator on Android.
          transform: [{ scale: pressed && !disabled && !busy ? 0.985 : 1 }],
        },
      ]}
    >
      {busy ? <ActivityIndicator color={text} /> : icon ? <Glyph name={icon} color={text} size={19} /> : null}
      <Txt kind="button" color={text} style={{ flexShrink: 1 }}>
        {label}
      </Txt>
    </Pressable>
  );
}

export function IconButton({
  icon,
  label,
  onPress,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
}) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconButton,
        { backgroundColor: c.surface, borderColor: c.line, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <Glyph name={icon} size={21} />
    </Pressable>
  );
}

export function Card({
  children,
  style,
}: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  const c = useColors();
  return (
    <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.line }, style]}>
      {children}
    </View>
  );
}

export type ChipTone = 'neutral' | 'warn' | 'error' | 'green' | 'success' | 'info' | 'primary';

export function Chip({
  children,
  tone = 'neutral',
  icon,
}: PropsWithChildren<{
  tone?: ChipTone;
  icon?: IconName | false;
}>) {
  const c = useColors();
  const [fill, ink, defaultIcon]: [string, string, IconName] =
    tone === 'error'
      ? [c.errorBg, c.error, 'close-circle-outline']
      : tone === 'warn'
        ? [c.warnBg, c.warn, 'alert-outline']
        : tone === 'green' || tone === 'success'
          ? [c.successSoft, c.success, 'check-circle-outline']
          : tone === 'primary'
            ? [c.primarySoft, c.primary, 'creation']
            : tone === 'info'
              ? [c.infoSoft, c.info, 'information-outline']
              : [c.soft, c.muted, 'information-outline'];

  const iconName = icon === false ? null : icon ?? defaultIcon;
  return (
    <View style={[styles.chip, { backgroundColor: fill }]}>
      {iconName ? <Glyph name={iconName} size={13} color={ink} /> : null}
      <Txt kind="caption" color={ink} style={{ fontWeight: '600' }}>
        {children}
      </Txt>
    </View>
  );
}

export function ProgressBar({
  value,
  max = 100,
  color,
  trackColor,
  height = 8,
}: {
  value: number;
  max?: number;
  color?: string;
  trackColor?: string;
  height?: number;
}) {
  const c = useColors();
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max, now: value }}
      style={{
        height,
        width: '100%',
        backgroundColor: trackColor ?? c.soft,
        borderRadius: 999,
        overflow: 'hidden',
      }}
    >
      <View
        style={{
          height: '100%',
          width: `${pct}%`,
          backgroundColor: color ?? c.primary,
          borderRadius: 999,
        }}
      />
    </View>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly { key: T; label: string }[];
  value: T;
  onChange: (next: T) => void;
}) {
  const c = useColors();
  return (
    <View
      style={{
        flexDirection: 'row',
        backgroundColor: c.soft,
        borderRadius: 14,
        padding: 4,
        gap: 4,
      }}
    >
      {options.map((item) => {
        const active = item.key === value;
        return (
          <Pressable
            key={item.key}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(item.key)}
            style={({ pressed }) => [
              {
                flex: 1,
                minHeight: 40,
                borderRadius: 10,
                alignItems: 'center',
                justifyContent: 'center',
                paddingHorizontal: 8,
                backgroundColor: active ? c.surface : 'transparent',
                opacity: pressed ? 0.78 : 1,
              },
              active && Platform.OS === 'web'
                ? ({ boxShadow: '0px 1px 4px rgba(11, 59, 54, 0.1)' } as ViewStyle)
                : undefined,
            ]}
          >
            <Txt
              kind="small"
              color={active ? c.ink : c.muted}
              style={{ fontWeight: active ? '700' : '600', textAlign: 'center' }}
            >
              {item.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Screen({
  children,
  title,
  eyebrow,
  detail,
  action,
  back,
  fallback = '/',
  contentStyle,
  ...scrollProps
}: PropsWithChildren<{
  title?: string;
  eyebrow?: string;
  detail?: string;
  action?: ReactNode;
  back?: boolean;
  fallback?: Href;
  contentStyle?: StyleProp<ViewStyle>;
} & Pick<ScrollViewProps, 'scrollEnabled'>>) {
  const c = useColors();
  const router = useRouter();
  const { t } = useI18n();
  return (
    <SafeAreaView
      edges={back ? ['top', 'bottom', 'left', 'right'] : ['top', 'left', 'right']}
      style={{ flex: 1, backgroundColor: c.bg }}
    >
      <ScrollView {...scrollProps} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.container}>
        <View style={[styles.column, contentStyle]}>
          {(back || title || eyebrow || action) && (
            <View style={styles.header}>
              {back && (
                <IconButton
                  icon="arrow-left"
                  label={t('common.back')}
                  onPress={() => (router.canGoBack() ? router.back() : router.replace(fallback))}
                />
              )}
              <View style={styles.flex}>
                {eyebrow ? (
                  <Txt
                    kind="caption"
                    color={c.muted}
                    style={{ textTransform: 'uppercase', letterSpacing: 0.6 }}
                  >
                    {eyebrow}
                  </Txt>
                ) : null}
                {title ? <Txt kind="title">{title}</Txt> : null}
                {detail ? <Txt kind="muted">{detail}</Txt> : null}
              </View>
              {action}
            </View>
          )}
          {children}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export function Heading({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <View style={styles.spread}>
      <Txt kind="heading">{title}</Txt>
      {action}
    </View>
  );
}

export function Empty({
  icon,
  title,
  detail,
  action,
}: {
  icon: IconName;
  title: string;
  detail: string;
  action?: ReactNode;
}) {
  const c = useColors();
  return (
    <Card style={{ alignItems: 'center', paddingVertical: 28, gap: 10 }}>
      <View style={[styles.mark, { backgroundColor: c.soft }]}>
        <Glyph name={icon} color={c.primary} size={26} />
      </View>
      <Txt kind="heading" style={{ textAlign: 'center' }}>
        {title}
      </Txt>
      <Txt kind="muted" style={{ textAlign: 'center' }}>
        {detail}
      </Txt>
      {action}
    </Card>
  );
}

export function ActionRow({
  icon,
  title,
  detail,
  onPress,
  trailing,
  accent,
}: {
  icon: IconName;
  title: string;
  detail?: string;
  onPress: () => void;
  trailing?: ReactNode;
  accent?: boolean;
}) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={detail}
      onPress={onPress}
      style={({ pressed }) => [
        styles.action,
        {
          backgroundColor: c.surface,
          borderColor: accent ? c.primary : c.line,
          borderWidth: accent ? 1.5 : 1,
          opacity: pressed ? 0.75 : 1,
        },
      ]}
    >
      <View style={[styles.mark, { backgroundColor: accent ? c.primary : c.soft }]}>
        <Glyph name={icon} color={accent ? c.primaryText : c.primary} />
      </View>
      <View style={styles.flex}>
        <Txt kind="button">{title}</Txt>
        {detail ? <Txt kind="small">{detail}</Txt> : null}
      </View>
      {trailing ?? <Glyph name="chevron-right" color={c.muted} />}
    </Pressable>
  );
}

export function PartTile({
  part,
  onPress,
  selected,
  compact = false,
  badge,
}: {
  part: AnyPart;
  onPress?: () => void;
  selected?: boolean;
  compact?: boolean;
  badge?: ReactNode;
}) {
  const c = useColors();
  const { categoryLabel } = useI18n();
  const photo = partPhoto(part);
  const content = (
    <>
      <Image
        source={photo.source}
        accessibilityLabel={photo.label}
        resizeMode="cover"
        style={{
          width: compact ? 64 : 76,
          height: compact ? 60 : 76,
          borderRadius: 12,
          backgroundColor: c.soft,
        }}
      />
      <View style={[styles.flex, { gap: 3 }]}>
        <Txt kind="caption" color={c.muted} style={{ textTransform: 'uppercase', letterSpacing: 0.4 }}>
          {categoryLabel(part.category)}
        </Txt>
        <Txt kind="button">{part.name}</Txt>
        <Txt kind="mono" color={c.primary}>
          {catalogSpecs(part).map((value) => value.value).join(' · ')}
        </Txt>
        {badge ? <View style={{ marginTop: 2 }}>{badge}</View> : null}
      </View>
      {onPress ? (
        <Glyph
          name={selected ? 'check-circle' : 'chevron-right'}
          color={selected ? c.primary : c.muted}
        />
      ) : null}
    </>
  );

  if (!onPress) {
    return <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>{content}</Card>;
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={part.name}
      onPress={onPress}
      style={({ pressed }) => [
        styles.action,
        {
          backgroundColor: c.surface,
          borderColor: selected ? c.primary : c.line,
          borderWidth: selected ? 1.5 : 1,
          opacity: pressed ? 0.78 : 1,
        },
      ]}
    >
      {content}
    </Pressable>
  );
}

export function ErrorText({ children }: PropsWithChildren) {
  const c = useColors();
  return (
    <Text accessibilityRole="alert" style={[textStyles.body, { color: c.error }]}>
      {children}
    </Text>
  );
}

const textStyles = StyleSheet.create({
  display: { fontSize: 28, fontWeight: '700', lineHeight: 36, letterSpacing: -0.5, fontFamily: sansFamily },
  title: { fontSize: 22, fontWeight: '700', lineHeight: 30, letterSpacing: -0.3, fontFamily: sansFamily },
  heading: { fontSize: 18, fontWeight: '600', lineHeight: 26, fontFamily: sansFamily },
  body: { fontSize: 16, fontWeight: '400', lineHeight: 24, fontFamily: sansFamily },
  muted: { fontSize: 14, fontWeight: '400', lineHeight: 20, fontFamily: sansFamily },
  small: { fontSize: 13, fontWeight: '400', lineHeight: 19, fontFamily: sansFamily },
  caption: { fontSize: 12, fontWeight: '500', lineHeight: 16, letterSpacing: 0.2, fontFamily: sansFamily },
  button: { fontSize: 16, fontWeight: '600', lineHeight: 24, fontFamily: sansFamily },
  mono: { fontSize: 13, fontWeight: '500', lineHeight: 18, fontFamily: monoFamily },
});

export const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  spread: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  stack: { gap: 10 },
  group: { gap: 14 },
  container: { alignItems: 'center', paddingHorizontal: 16, paddingTop: 14, paddingBottom: 80 },
  column: { width: '100%', maxWidth: 660, gap: 18 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  card: { borderWidth: 1, borderRadius: 16, padding: 15, gap: 10 },
  action: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 64,
  },
  button: {
    minHeight: 48,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    gap: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconButton: {
    width: 44,
    height: 44,
    borderWidth: 1,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chip: {
    borderRadius: 999,
    paddingLeft: 8,
    paddingRight: 10,
    paddingVertical: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
  },
  mark: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
