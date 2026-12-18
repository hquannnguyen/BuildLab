import { View } from 'react-native';
import type { AnyPart } from '../domain/catalog';
import { AssetPreview } from './LabViewportSvg';
import { Txt, styles, useColors } from './kit';

function assetForPart(part: AnyPart) {
  switch (part.category) {
    case 'board': return 'board' as const;
    case 'cpu': return 'cpu' as const;
    case 'memory': return 'ram' as const;
    case 'storage': return part.storageInterface === 'SATA' ? ('sata' as const) : ('nvme' as const);
    case 'psu': return 'psu' as const;
    case 'cooler': return 'cooler' as const;
    case 'gpu':
    case 'case':
    case 'cable':
      return 'board' as const;
  }
}

export function Part3DViewer({ part }: { part: AnyPart }) {
  const c = useColors();
  return (
    <View style={styles.stack}>
      <View
        style={{
          width: '100%',
          height: 210,
          borderRadius: 14,
          backgroundColor: c.hero,
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: c.line,
        }}
      >
        <AssetPreview asset={assetForPart(part)} />
      </View>
      <Txt kind="small" color={c.muted}>
        Mô hình 3D minh họa của {part.name}
      </Txt>
    </View>
  );
}
