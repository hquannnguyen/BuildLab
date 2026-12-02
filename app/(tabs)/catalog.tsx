import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { allCatalogParts, catalogCategories, catalogCategoryInfo, catalogSpecs, isCatalogCategory } from '../../src/domain/catalog';
import type { CatalogCategory } from '../../src/domain/catalog';
import { ActionRow, Empty, Glyph, PartTile, Screen, Txt, styles, useColors } from '../../src/ui/kit';

const searchable = (value: string) => value.toLocaleLowerCase('vi').normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/đ/g, 'd');

export default function Catalog() {
  const params = useLocalSearchParams<{ category?: string }>();
  const [category, setCategory] = useState<CatalogCategory | 'all'>(isCatalogCategory(params.category) ? params.category : 'all');
  const [query, setQuery] = useState('');
  const router = useRouter();
  const c = useColors();
  useEffect(() => { if (isCatalogCategory(params.category)) setCategory(params.category); }, [params.category]);
  const search = searchable(query.trim());
  const matching = allCatalogParts.filter((part) => (category === 'all' || category === part.category)
    && searchable(`${part.name} ${catalogCategoryInfo[part.category].short} ${catalogCategoryInfo[part.category].label} ${catalogSpecs(part).map((item) => item.value).join(' ')}`).includes(search));
  return <Screen title="Lý thuyết linh kiện" detail="Nhận diện qua ảnh thật, mô hình 3D và tra thông số đầy đủ của PC.">
    <ActionRow icon="school-outline" title="Bài học lý thuyết, sơ đồ & Quizz"
      detail="Học cấu tạo 7 nhóm linh kiện, xem sơ đồ quy trình lắp ráp và làm quizz kiểm tra."
      onPress={() => router.push('/theory')} />
    <View style={[styles.row, { backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, borderRadius: 13, paddingHorizontal: 12 }]}>
      <Glyph name="magnify" color={c.muted} />
      <TextInput accessibilityLabel="Tìm linh kiện" placeholder="Tìm linh kiện" placeholderTextColor={c.muted}
        onChangeText={setQuery} value={query} autoCorrect={false} style={{ flex: 1, minHeight: 49, color: c.ink, fontSize: 16 }} />
    </View>
    <View style={styles.wrap}>
      {(['all', ...catalogCategories] as const).map((key) => <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected: category === key }}
        onPress={() => setCategory(key)}
        style={{ minHeight: 45, justifyContent: 'center', paddingHorizontal: 12, backgroundColor: category === key ? c.primary : c.surface,
          borderWidth: 1, borderColor: category === key ? c.primary : c.line, borderRadius: 11 }}>
        <Txt kind="small" color={category === key ? c.primaryText : c.ink}>{key === 'all' ? 'Tất cả' : catalogCategoryInfo[key].short}</Txt>
      </Pressable>)}
    </View>
    <View style={styles.stack}>
      {matching.map((part) => <PartTile key={part.id} part={part} onPress={() => router.push({ pathname: '/part/[id]', params: { id: part.id } })} />)}
      {!matching.length && <Empty title="Chưa tìm thấy linh kiện" icon="magnify" detail="Thử tìm một tên khác hoặc chọn nhóm khác." />}
    </View>
  </Screen>;
}
