import { Image, Linking, Pressable, View } from 'react-native';
import { Sheet } from './Sheet';
import { Button, Chip, Glyph, Txt, styles, useColors } from './kit';
import { getLessonVisual, type LessonVisualKey } from './partMedia';

export type AnnotationSheetData = {
  stt: number;
  total: number;
  english: string;
  vietnamese: string;
  groupLabel: string;
  photoKey: LessonVisualKey;
  summary: string;
  howTo: string;
  caution: string;
  howToTitle?: string;
};

export function AnnotationDetailSheet({
  data,
  onPrev,
  onNext,
  onClose,
  installAction,
}: {
  data: AnnotationSheetData;
  onPrev(): void;
  onNext(): void;
  onClose(): void;
  installAction?: { label: string; onPress: () => void };
}) {
  const c = useColors();
  const photo = getLessonVisual(data.photoKey);
  const photoUrl = photo.url;

  return (
    <Sheet title={`#${data.stt}. ${data.vietnamese}`} close={onClose}>
      <View style={styles.spread}>
        <View style={styles.wrap}>
          <Chip tone="green">{`#${data.stt}/${data.total}`}</Chip>
          <Chip tone="neutral">{data.groupLabel}</Chip>
        </View>
        <View style={styles.row}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Linh kiện trước"
            onPress={onPrev}
            style={({ pressed }) => ({
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 8,
              backgroundColor: c.soft,
              borderWidth: 1,
              borderColor: c.line,
              opacity: pressed ? 0.72 : 1,
            })}
          >
            <Txt kind="small" color={c.primary} style={{ fontWeight: '800' }}>
              ◀ Trước
            </Txt>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Linh kiện tiếp theo"
            onPress={onNext}
            style={({ pressed }) => ({
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 8,
              backgroundColor: c.soft,
              borderWidth: 1,
              borderColor: c.line,
              opacity: pressed ? 0.72 : 1,
            })}
          >
            <Txt kind="small" color={c.primary} style={{ fontWeight: '800' }}>
              Tiếp ▶
            </Txt>
          </Pressable>
        </View>
      </View>

      <View
        style={{
          borderRadius: 12,
          borderWidth: 1,
          borderColor: c.line,
          backgroundColor: c.surface,
          overflow: 'hidden',
        }}
      >
        <View style={[styles.spread, { paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: c.line }]}>
          <Txt kind="small" color={c.muted}>
            English
          </Txt>
          <Txt kind="button" color={c.primary} style={{ flexShrink: 1, textAlign: 'right' }}>
            {data.english}
          </Txt>
        </View>
        <View style={[styles.spread, { paddingHorizontal: 12, paddingVertical: 8 }]}>
          <Txt kind="small" color={c.muted}>
            Tiếng Việt
          </Txt>
          <Txt kind="button" style={{ flexShrink: 1, textAlign: 'right' }}>
            {data.vietnamese}
          </Txt>
        </View>
      </View>

      <View style={{ gap: 6 }}>
        <Chip tone="green">Ảnh linh kiện thực tế</Chip>
        <Image
          source={photo.source}
          accessibilityLabel={photo.label}
          resizeMode="contain"
          style={{ width: '100%', height: 178, backgroundColor: c.soft, borderRadius: 12 }}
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

      <View style={{ gap: 4 }}>
        <Txt kind="button">Mô tả & Chức năng</Txt>
        <Txt>{data.summary}</Txt>
      </View>

      <View style={{ backgroundColor: c.soft, borderRadius: 12, padding: 12, gap: 4 }}>
        <View style={styles.row}>
          <Glyph name="wrench-outline" color={c.primary} size={18} />
          <Txt kind="button" color={c.primary}>
            {data.howToTitle ?? 'Cách nhận biết & lắp đặt'}
          </Txt>
        </View>
        <Txt>{data.howTo}</Txt>
      </View>

      <View style={{ backgroundColor: c.warnBg, borderRadius: 12, padding: 12, gap: 4 }}>
        <View style={styles.row}>
          <Glyph name="alert-circle-outline" color={c.warn} size={18} />
          <Txt kind="button" color={c.warn}>
            Lưu ý kỹ thuật
          </Txt>
        </View>
        <Txt>{data.caution}</Txt>
      </View>

      <View style={styles.wrap}>
        {installAction && (
          <Button label={installAction.label} icon="check" onPress={installAction.onPress} />
        )}
        <Button label="Đóng" secondary={Boolean(installAction)} onPress={onClose} />
      </View>
    </Sheet>
  );
}
