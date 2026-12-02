import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useRouter } from 'expo-router';
import type { Href } from 'expo-router';
import type { ComponentProps, PropsWithChildren, ReactNode } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ScrollViewProps, StyleProp, TextStyle, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { AnyPart } from '../domain/catalog';
import { catalogCategoryInfo, catalogSpecs } from '../domain/catalog';
import { useProgress } from '../data/progress';
import { getTheme } from './theme';
import { partPhoto } from './partMedia';

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];
export function useColors() { return getTheme(useProgress().state.theme); }
export function Glyph({ name, size = 22, color }: { name: IconName; size?: number; color?: string }) {
  const colors = useColors();
  return <MaterialCommunityIcons name={name} size={size} color={color ?? colors.ink} accessible={false}
    accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden />;
}

export function Txt({ children, style, kind = 'body', color }: PropsWithChildren<{
  style?: StyleProp<TextStyle>; kind?: keyof typeof textStyles; color?: string;
}>) {
  const colors = useColors();
  return <Text accessibilityRole={kind === 'heading' || kind === 'title' ? 'header' : undefined}
    style={[textStyles[kind], { color: color ?? (kind === 'muted' || kind === 'small' ? colors.muted : colors.ink) }, style]}>
    {children}
  </Text>;
}

export function Button({ label, onPress, icon, secondary = false, disabled, busy }: {
  label: string; onPress: () => void; icon?: IconName; secondary?: boolean; disabled?: boolean; busy?: boolean;
}) {
  const c = useColors();
  const text = secondary ? c.primary : c.primaryText;
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: disabled || busy, busy }}
    onPress={onPress} disabled={disabled || busy}
    style={({ pressed }) => [styles.button, { backgroundColor: secondary ? c.soft : c.primary,
      opacity: disabled ? .42 : pressed ? .76 : 1 }]}>
    {busy ? <ActivityIndicator color={text} /> : icon ? <Glyph name={icon} color={text} size={19} /> : null}
    <Txt kind="button" color={text}>{label}</Txt>
  </Pressable>;
}

export function IconButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const c = useColors();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    style={({ pressed }) => [styles.iconButton, { backgroundColor: c.surface, borderColor: c.line, opacity: pressed ? .65 : 1 }]}>
    <Glyph name={icon} size={21} />
  </Pressable>;
}

export function Card({ children, style }: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  const c = useColors();
  return <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.line }, style]}>{children}</View>;
}

export function Chip({ children, tone = 'neutral' }: PropsWithChildren<{ tone?: 'neutral' | 'warn' | 'error' | 'green' }>) {
  const c = useColors();
  const [fill, ink] = tone === 'error' ? [c.errorBg, c.error]
    : tone === 'warn' ? [c.warnBg, c.warn]
      : tone === 'green' ? [c.soft, c.primary] : [c.bg, c.muted];
  return <View style={[styles.chip, { backgroundColor: fill }]}><Txt kind="small" color={ink} style={{ fontWeight: '700' }}>{children}</Txt></View>;
}

export function Screen({ children, title, detail, action, back, fallback = '/', contentStyle, ...scrollProps }: PropsWithChildren<{
  title?: string; detail?: string; action?: ReactNode; back?: boolean; fallback?: Href; contentStyle?: StyleProp<ViewStyle>;
} & Pick<ScrollViewProps, 'scrollEnabled'>>) {
  const c = useColors();
  const router = useRouter();
  return <SafeAreaView edges={back ? ['top', 'bottom', 'left', 'right'] : ['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.bg }}>
    <ScrollView {...scrollProps} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.container}>
      <View style={[styles.column, contentStyle]}>
        {(back || title || action) && <View style={styles.header}>
          {back && <IconButton icon="arrow-left" label="Quay lại" onPress={() => router.canGoBack() ? router.back() : router.replace(fallback)} />}
          <View style={styles.flex}>{title && <Txt kind="title">{title}</Txt>}{detail && <Txt kind="muted">{detail}</Txt>}</View>
          {action}
        </View>}
        {children}
      </View>
    </ScrollView>
  </SafeAreaView>;
}

export function Heading({ title, action }: { title: string; action?: ReactNode }) {
  return <View style={styles.spread}><Txt kind="heading">{title}</Txt>{action}</View>;
}

export function Empty({ icon, title, detail, action }: { icon: IconName; title: string; detail: string; action?: ReactNode }) {
  const c = useColors();
  return <Card style={{ alignItems: 'center', paddingVertical: 28, gap: 10 }}>
    <View style={[styles.mark, { backgroundColor: c.soft }]}><Glyph name={icon} color={c.primary} size={26} /></View>
    <Txt kind="heading" style={{ textAlign: 'center' }}>{title}</Txt>
    <Txt kind="muted" style={{ textAlign: 'center' }}>{detail}</Txt>
    {action}
  </Card>;
}

export function ActionRow({ icon, title, detail, onPress, trailing }: {
  icon: IconName; title: string; detail?: string; onPress: () => void; trailing?: ReactNode;
}) {
  const c = useColors();
  return <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityHint={detail} onPress={onPress} style={({ pressed }) => [
    styles.action, { backgroundColor: c.surface, borderColor: c.line, opacity: pressed ? .7 : 1 },
  ]}>
    <View style={[styles.mark, { backgroundColor: c.soft }]}><Glyph name={icon} color={c.primary} /></View>
    <View style={styles.flex}><Txt kind="button">{title}</Txt>{detail && <Txt kind="small">{detail}</Txt>}</View>
    {trailing ?? <Glyph name="chevron-right" color={c.muted} />}
  </Pressable>;
}

export function PartTile({ part, onPress, selected, compact = false }: {
  part: AnyPart; onPress?: () => void; selected?: boolean; compact?: boolean;
}) {
  const c = useColors();
  const photo = partPhoto(part);
  const content = <>
    <Image source={photo.source} accessibilityLabel={photo.label} resizeMode="cover"
      style={{ width: compact ? 69 : 86, height: compact ? 59 : 78, borderRadius: 10, backgroundColor: c.soft }} />
    <View style={styles.flex}>
      <Txt kind="small">{catalogCategoryInfo[part.category].label}</Txt>
      <Txt kind="button">{part.name}</Txt>
      <Txt kind="small">{catalogSpecs(part).map((value) => value.value).join(' · ')}</Txt>
    </View>
    {onPress && <Glyph name={selected ? 'check-circle' : 'chevron-right'} color={selected ? c.primary : c.muted} />}
  </>;
  if (!onPress) return <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>{content}</Card>;
  return <Pressable accessibilityRole="button" accessibilityState={{ selected }} accessibilityLabel={part.name}
    onPress={onPress} style={({ pressed }) => [styles.action, { backgroundColor: c.surface,
      borderColor: selected ? c.primary : c.line, opacity: pressed ? .75 : 1 }]}>{content}</Pressable>;
}

export function ErrorText({ children }: PropsWithChildren) {
  const c = useColors();
  return <Text accessibilityRole="alert" style={[textStyles.body, { color: c.error }]}>{children}</Text>;
}

const textStyles = StyleSheet.create({
  title: { fontSize: 31, fontWeight: '800', lineHeight: 37, letterSpacing: -.95 },
  heading: { fontSize: 21, fontWeight: '800', lineHeight: 28, letterSpacing: -.35 },
  body: { fontSize: 16, lineHeight: 24 },
  muted: { fontSize: 15, lineHeight: 22 },
  small: { fontSize: 13, lineHeight: 19 },
  button: { fontSize: 16, fontWeight: '700', lineHeight: 22 },
});
export const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  spread: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  stack: { gap: 10 },
  group: { gap: 14 },
  container: { alignItems: 'center', paddingHorizontal: 19, paddingTop: 14, paddingBottom: 26 },
  column: { width: '100%', maxWidth: 660, gap: 20 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: 47 },
  card: { borderWidth: 1, borderRadius: 16, padding: 15, gap: 10 },
  action: { borderWidth: 1, borderRadius: 14, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64 },
  button: { minHeight: 50, paddingHorizontal: 15, paddingVertical: 10, borderRadius: 12, gap: 9, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  iconButton: { width: 46, height: 46, borderWidth: 1, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  chip: { borderRadius: 8, paddingHorizontal: 9, paddingVertical: 4, alignSelf: 'flex-start' },
  mark: { width: 46, height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
