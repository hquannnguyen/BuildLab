import { Linking, View } from 'react-native';
import { ActionRow, Button, Txt, styles, useColors } from './kit';



import type { ManualPdfId } from './sceneShared';
export type { ManualPdfId } from './sceneShared';
export function EmbeddedVideo({
  videoId,
  title,
}: {
  videoId: string;
  title: string;
}) {
  const c = useColors();
  const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;
  return (
    <View
      style={{
        borderRadius: 12,
        borderWidth: 1,
        borderColor: c.line,
        backgroundColor: c.soft,
        padding: 12,
        gap: 8,
      }}
    >
      <Txt kind="button">{title}</Txt>
      <ActionRow
        title="Mở video hướng dẫn trên YouTube"
        icon="play-circle-outline"
        onPress={() => {
          void Linking.openURL(watchUrl).catch(() => {});
        }}
      />
    </View>
  );
}

export function EmbeddedPdfViewer({
  manualId,
  title,
  fallbackUrl,
  onClose,
}: {
  manualId: ManualPdfId;
  title: string;
  fallbackUrl: string;
  onClose(): void;
}) {
  const c = useColors();
  return (
    <View
      style={[
        styles.stack,
        {
          borderRadius: 12,
          borderWidth: 1,
          borderColor: c.primary,
          backgroundColor: c.soft,
          padding: 12,
        },
      ]}
    >
      <View style={styles.spread}>
        <Txt kind="button" color={c.primary}>
          {title} ({manualId.toUpperCase()})
        </Txt>
        <Button label="Đóng" secondary onPress={onClose} />
      </View>
      <Txt kind="small">
        Trên thiết bị di động, bấm nút dưới để mở tài liệu PDF bằng trình đọc mặc định của hệ thống.
      </Txt>
      <Button
        label="Mở PDF trên thiết bị"
        icon="file-pdf-box"
        onPress={() => {
          void Linking.openURL(fallbackUrl).catch(() => {});
        }}
      />
    </View>
  );
}
