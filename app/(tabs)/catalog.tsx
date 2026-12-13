import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { useProgress } from '../../src/data/progress';
import {
  allCatalogParts,
  catalogCategories,
  catalogCategoryInfo,
  catalogSpecs,
  isCatalogCategory,
  isCategory,
} from '../../src/domain/catalog';
import type { AnyPart, CatalogCategory } from '../../src/domain/catalog';
import { evaluate } from '../../src/domain/learning';
import { useI18n } from '../../src/ui/i18n';
import { Chip, Empty, Glyph, PartTile, Screen, Txt, styles, useColors } from '../../src/ui/kit';

const searchable = (value: string) =>
  value.toLocaleLowerCase('vi').normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/đ/g, 'd');

export default function Catalog() {
  const params = useLocalSearchParams<{ category?: string }>();
  const [category, setCategory] = useState<CatalogCategory | 'all'>(
    isCatalogCategory(params.category) ? params.category : 'all',
  );
  const [query, setQuery] = useState('');
  const [sortAlpha, setSortAlpha] = useState(false);
  const { state } = useProgress();
  const { t, categoryLabel, categoryShort, locale } = useI18n();
  const router = useRouter();
  const c = useColors();

  useEffect(() => {
    if (isCatalogCategory(params.category)) setCategory(params.category);
  }, [params.category]);

  const activeBuild = state.builds.find((b) => b.id === state.activeId);
  const search = searchable(query.trim());

  const filtered = allCatalogParts.filter((part) => {
    if (category !== 'all' && category !== part.category) return false;
    const text = `${part.name} ${categoryShort(part.category)} ${categoryLabel(part.category)} ${catalogCategoryInfo[part.category].label} ${catalogSpecs(part).map((item) => item.value).join(' ')}`;
    return searchable(text).includes(search);
  });

  const matching = sortAlpha ? [...filtered].sort((a, b) => a.name.localeCompare(b.name, locale)) : filtered;

  function renderBadge(part: AnyPart) {
    if (activeBuild && isCategory(part.category)) {
      if (activeBuild.selection[part.category] === part.id) {
        return <Chip tone="success">{t('catalog.inBuild')}</Chip>;
      }
      if (part.category !== 'board' && part.category !== 'psu' && activeBuild.selection.board) {
        const conflict = evaluate({ ...activeBuild.selection, [part.category]: part.id }).find(
          (chk) => chk.status === 'conflict' && chk.part.id === part.id,
        );
        if (conflict) {
          return <Chip tone="error">{t('catalog.conflict')}</Chip>;
        }
      }
    }
    const primarySpec = catalogSpecs(part)[0]?.value;
    return primarySpec ? <Chip tone="info">{primarySpec}</Chip> : undefined;
  }

  return (
    <Screen title={t('catalog.title')} detail={t('catalog.detail')}>
      {/* Search & Sort Bar */}
      <View style={[styles.row, { gap: 8 }]}>
        <View
          style={[
            styles.row,
            styles.flex,
            {
              backgroundColor: c.surface,
              borderWidth: 1,
              borderColor: c.line,
              borderRadius: 14,
              paddingHorizontal: 12,
              minHeight: 48,
            },
          ]}
        >
          <Glyph name="magnify" color={c.muted} size={20} />
          <TextInput
            accessibilityLabel={t('catalog.searchPlaceholder')}
            placeholder={t('catalog.searchPlaceholder')}
            placeholderTextColor={c.muted}
            onChangeText={setQuery}
            value={query}
            autoCorrect={false}
            style={{ flex: 1, minHeight: 46, color: c.ink, fontSize: 15 }}
          />
          {query ? (
            <Pressable accessibilityRole="button" accessibilityLabel={t('catalog.clearSearch')} onPress={() => setQuery('')}>
              <Glyph name="close-circle" color={c.muted} size={18} />
            </Pressable>
          ) : null}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('catalog.sortA11y')}
          onPress={() => setSortAlpha((v) => !v)}
          style={({ pressed }) => ({
            width: 48,
            height: 48,
            borderRadius: 14,
            backgroundColor: sortAlpha ? c.primarySoft : c.surface,
            borderWidth: 1,
            borderColor: sortAlpha ? c.primary : c.line,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: pressed ? 0.72 : 1,
          })}
        >
          <Glyph name="tune-variant" color={sortAlpha ? c.primary : c.ink} size={20} />
        </Pressable>
      </View>

      {/* Horizontal Filter Pills */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {(['all', ...catalogCategories] as const).map((key) => {
          const active = category === key;
          const label = key === 'all' ? t('catalog.all') : categoryShort(key);
          const icon = key === 'all' ? ('layers-outline' as const) : catalogCategoryInfo[key].icon;
          return (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => setCategory(key)}
              style={({ pressed }) => ({
                minHeight: 40,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                paddingHorizontal: 13,
                borderRadius: 999,
                backgroundColor: active ? c.primary : c.surface,
                borderWidth: 1,
                borderColor: active ? c.primary : c.line,
                opacity: pressed ? 0.75 : 1,
              })}
            >
              <Glyph name={icon} size={16} color={active ? c.primaryText : c.ink} />
              <Txt kind="small" color={active ? c.primaryText : c.ink} style={{ fontWeight: '600' }}>
                {label}
              </Txt>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Result Count Bar */}
      <View style={styles.spread}>
        <Txt kind="small" color={c.ink} style={{ fontWeight: '700' }}>
          {t('catalog.count', { count: matching.length })}
        </Txt>
        <Txt kind="small" color={c.primary} style={{ fontWeight: '600' }}>
          {t('catalog.sortLabel', { mode: sortAlpha ? t('catalog.sortAlpha') : t('catalog.sortCategory') })}
        </Txt>
      </View>

      {/* List */}
      <View style={styles.stack}>
        {matching.map((part) => (
          <PartTile
            key={part.id}
            part={part}
            badge={renderBadge(part)}
            onPress={() => router.push({ pathname: '/part/[id]', params: { id: part.id } })}
          />
        ))}
        {!matching.length && (
          <Empty
            title={t('catalog.emptyTitle')}
            icon="magnify"
            detail={t('catalog.emptyDetail')}
          />
        )}
      </View>
    </Screen>
  );
}
