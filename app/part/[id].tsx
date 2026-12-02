import { useLocalSearchParams } from 'expo-router';
import { Image, Linking, Pressable, View } from 'react-native';
import { catalogCategoryInfo, catalogSpecs, getCatalogPart } from '../../src/domain/catalog';
import { Card, Chip, Empty, Screen, Txt, styles, useColors } from '../../src/ui/kit';
import { Part3DViewer } from '../../src/ui/Part3DViewer';
import { getPhoto, partPhoto } from '../../src/ui/partMedia';

export default function PartDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const part = getCatalogPart(id);
  const c = useColors();
  const photo = part ? partPhoto(part) : null;
  return <Screen back fallback="/catalog" title={part?.name ?? 'Linh kiện'} detail={part ? catalogCategoryInfo[part.category].label : undefined}>
    {part && photo ? <>
      <Card>
        <Chip tone="green">Mô hình 3D tương tác</Chip>
        <Part3DViewer part={part} />
      </Card>
      <Card>
        <Chip tone="green">Ảnh linh kiện thật</Chip>
        <Image source={photo.source} accessibilityLabel={photo.label} resizeMode="contain"
          style={{ width: '100%', height: 208, backgroundColor: c.soft, borderRadius: 12 }} />
        <Txt kind="button">{photo.label}</Txt>
        <Txt kind="small">Ảnh dùng để nhận diện. Thông số phía dưới thuộc cấu hình mẫu {part.name}.</Txt>
        {photo.url ? (
          <Pressable accessibilityRole="link" onPress={() => { void Linking.openURL(photo.url).catch(() => {}); }}
            style={{ minHeight: 44, justifyContent: 'center' }}><Txt kind="small" color={c.primary}>{photo.author} · {photo.license}</Txt></Pressable>
        ) : (
          <Txt kind="small" color={c.muted}>{photo.author} · {photo.license}</Txt>
        )}
      </Card>
      <Card><Txt kind="heading">Thông số</Txt>
        {catalogSpecs(part).map((item) => <View style={styles.spread} key={item.label}>
          <Txt kind="muted">{item.label}</Txt><Txt kind="button">{item.value}</Txt>
        </View>)}
      </Card>
      <Card><Txt kind="heading">Cách nhận biết</Txt><Txt>{part.summary}</Txt></Card>
      {part.category === 'board' && part.socket === 'LGA1700' && <Card>
        <Txt kind="heading">Chi tiết socket LGA1700</Txt>
        <Image source={getPhoto('socket').source} accessibilityLabel={getPhoto('socket').label} resizeMode="contain"
          style={{ width: '100%', height: 178, backgroundColor: c.soft, borderRadius: 12 }} />
        <Pressable accessibilityRole="link" style={{ minHeight: 44, justifyContent: 'center' }}
          onPress={() => { void Linking.openURL(getPhoto('socket').url).catch(() => {}); }}>
          <Txt kind="small" color={c.primary}>{getPhoto('socket').author} · {getPhoto('socket').license}</Txt>
        </Pressable>
      </Card>}
    </> : <Empty title="Không tìm thấy linh kiện" detail="Mở lại danh mục để chọn linh kiện." icon="cpu-64-bit" />}
  </Screen>;
}
