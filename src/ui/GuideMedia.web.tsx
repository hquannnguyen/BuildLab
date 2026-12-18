import { Linking, View } from 'react-native';
import { Button, Txt, styles, useColors } from './kit';



import type { ManualPdfId } from './sceneShared';
export type { ManualPdfId } from './sceneShared';
const pdfAssets: Record<ManualPdfId, unknown> = {
  intel: require('../../assets/manuals/Intel-LGA1700-Processor-Install.pdf'),
  msi: require('../../assets/manuals/MSI-PRO-B660M-A-DDR4-User-Guide.pdf'),
  corsair: require('../../assets/manuals/Corsair-4000D-Quick-Start-Guide.pdf'),
};

function resolveUri(mod: unknown): string {
  if (typeof mod === 'string') return mod;
  if (mod && typeof mod === 'object') {
    const rec = mod as { uri?: string; default?: string };
    if (typeof rec.uri === 'string') return rec.uri;
    if (typeof rec.default === 'string') return rec.default;
  }
  return '';
}

export function EmbeddedVideo({
  videoId,
  title,
}: {
  videoId: string;
  title: string;
}) {
  const c = useColors();
  const embedUrl = `https://www.youtube.com/embed/${videoId}?rel=0`;
  return (
    <View style={{ gap: 6 }}>
      <Txt kind="button">{title}</Txt>
      <View
        style={{
          width: '100%',
          aspectRatio: 16 / 9,
          borderRadius: 12,
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: c.line,
          backgroundColor: '#0E1C17',
        }}
      >
        <iframe
          title={title}
          src={embedUrl}
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          style={{ width: '100%', height: '100%', border: 'none', display: 'block' }}
        />
      </View>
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
  const pdfUri = resolveUri(pdfAssets[manualId]) || fallbackUrl;
  return (
    <View
      style={[
        styles.stack,
        {
          borderRadius: 12,
          borderWidth: 1.5,
          borderColor: c.primary,
          backgroundColor: c.soft,
          padding: 10,
        },
      ]}
    >
      <View style={styles.spread}>
        <Txt kind="button" color={c.primary} style={styles.flex}>
          Trình xem PDF: {title}
        </Txt>
        <View style={styles.row}>
          <Button
            label="Tab mới"
            icon="open-in-new"
            secondary
            onPress={() => {
              void Linking.openURL(pdfUri).catch(() => {});
            }}
          />
          <Button label="Đóng" secondary onPress={onClose} />
        </View>
      </View>
      <View
        style={{
          width: '100%',
          height: 520,
          borderRadius: 10,
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: c.line,
          backgroundColor: '#FFFFFF',
        }}
      >
        <iframe
          title={`PDF ${title}`}
          src={pdfUri}
          style={{ width: '100%', height: '100%', border: 'none', display: 'block' }}
        />
      </View>
    </View>
  );
}
