import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Linking, Pressable, View } from 'react-native';
import { useProgress } from '../../src/data/progress';
import { catalogCategoryInfo, catalogSpecs, getCatalogPart, isCategory } from '../../src/domain/catalog';
import { evaluate } from '../../src/domain/learning';
import { Button, Card, Chip, Empty, Glyph, Screen, Txt, styles, useColors } from '../../src/ui/kit';
import { Part3DViewer } from '../../src/ui/Part3DViewer';
import { getPhoto, partPhoto } from '../../src/ui/partMedia';

const ruleSpecLabels = new Set(['Socket', 'RAM hỗ trợ', 'Lưu trữ', 'Thế hệ', 'Giao tiếp']);

export default function PartDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { state } = useProgress();
  const part = getCatalogPart(id);
  const c = useColors();
  const [show3D, setShow3D] = useState(false);

  const photo = part ? partPhoto(part) : null;
  const activeBuild = state.builds.find((b) => b.id === state.activeId);

  let compatChip: { tone: 'success' | 'error'; label: string } | null = null;
  if (part && activeBuild && isCategory(part.category)) {
    if (activeBuild.selection[part.category] === part.id) {
      compatChip = { tone: 'success', label: 'Đang dùng trong build' };
    } else if (part.category !== 'psu' && activeBuild.selection.board) {
      const check = evaluate({ ...activeBuild.selection, [part.category]: part.id }).find(
        (entry) => entry.status === 'conflict' && entry.part.id === part.id,
      );
      compatChip = check
        ? { tone: 'error', label: 'Xung đột build hiện tại' }
        : { tone: 'success', label: 'Tương thích build' };
    }
  }

  return (
    <Screen
      back
      fallback="/catalog"
      eyebrow={part ? catalogCategoryInfo[part.category].label.toUpperCase() : undefined}
      title={part?.name ?? 'Linh kiện'}
    >
      {part && photo ? (
        <>
          <Card style={{ padding: 14, gap: 12 }}>
            <Image
              source={photo.source}
              accessibilityLabel={photo.label}
              resizeMode="contain"
              style={{ width: '100%', height: 210, backgroundColor: c.soft, borderRadius: 14 }}
            />
            <View style={styles.wrap}>
              <Chip tone="primary">{catalogCategoryInfo[part.category].short}</Chip>
              {compatChip ? <Chip tone={compatChip.tone}>{compatChip.label}</Chip> : null}
            </View>
            <Txt kind="title">{part.name}</Txt>
            <Txt kind="muted" style={{ color: c.ink }}>
              {part.summary}
            </Txt>
            {photo.url ? (
              <Pressable
                accessibilityRole="link"
                onPress={() => {
                  void Linking.openURL(photo.url).catch(() => {});
                }}
              >
                <Txt kind="small" color={c.primary}>
                  {`${photo.label} · ${photo.author} (${photo.license})`}
                </Txt>
              </Pressable>
            ) : (
              <Txt kind="small" color={c.muted}>
                {photo.label}
              </Txt>
            )}
          </Card>

          <Card style={{ padding: 0, overflow: 'hidden' }}>
            {catalogSpecs(part).map((item, idx, arr) => {
              const checked = ruleSpecLabels.has(item.label);
              return (
                <View
                  key={item.label}
                  style={[
                    styles.spread,
                    {
                      paddingHorizontal: 15,
                      paddingVertical: 13,
                      borderBottomWidth: idx < arr.length - 1 ? 1 : 0,
                      borderBottomColor: c.line,
                    },
                  ]}
                >
                  <View style={styles.row}>
                    <Txt kind="muted">{item.label}</Txt>
                    {checked ? <Glyph name="check-circle-outline" size={16} color={c.primary} /> : null}
                  </View>
                  <Txt kind="mono" color={c.ink}>
                    {item.value}
                  </Txt>
                </View>
              );
            })}
          </Card>

          <View
            style={{
              backgroundColor: c.infoSoft,
              borderRadius: 14,
              padding: 13,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <Glyph name="information-outline" color={c.info} size={20} />
            <Txt kind="small" color={c.ink} style={{ flex: 1 }}>
              Thông số có dấu ✓ được dùng trong 3 quy tắc kiểm tra tương thích.
            </Txt>
          </View>

          {show3D ? (
            <Card>
              <View style={styles.spread}>
                <Chip tone="primary">Mô hình 3D xoay 360°</Chip>
                <Pressable onPress={() => setShow3D(false)}>
                  <Txt kind="small" color={c.primary} style={{ fontWeight: '700' }}>
                    Thu gọn
                  </Txt>
                </Pressable>
              </View>
              <Part3DViewer part={part} />
            </Card>
          ) : null}

          {part.category === 'board' && part.socket === 'LGA1700' && (
            <Card>
              <Txt kind="heading">Chi tiết socket LGA1700</Txt>
              <Image
                source={getPhoto('socket').source}
                accessibilityLabel={getPhoto('socket').label}
                resizeMode="contain"
                style={{ width: '100%', height: 178, backgroundColor: c.soft, borderRadius: 12 }}
              />
              <Pressable
                accessibilityRole="link"
                onPress={() => {
                  void Linking.openURL(getPhoto('socket').url).catch(() => {});
                }}
              >
                <Txt kind="small" color={c.primary}>
                  {getPhoto('socket').author} · {getPhoto('socket').license}
                </Txt>
              </Pressable>
            </Card>
          )}

          <View style={styles.stack}>
            <Button
              secondary
              fullWidth
              icon="cube-outline"
              label={show3D ? 'Ẩn mô hình 3D' : 'Xem mô hình 3D'}
              onPress={() => setShow3D((v) => !v)}
            />
            {isCategory(part.category) ? (
              <Button
                fullWidth
                icon="plus"
                label="Chọn cho cấu hình"
                onPress={() =>
                  router.push(
                    activeBuild
                      ? { pathname: '/build/[id]', params: { id: activeBuild.id } }
                      : { pathname: '/build/[id]', params: { id: 'new' } },
                  )
                }
              />
            ) : null}
          </View>
        </>
      ) : (
        <Empty
          title="Không tìm thấy linh kiện"
          detail="Mở lại danh mục để chọn linh kiện."
          icon="cpu-64-bit"
        />
      )}
    </Screen>
  );
}
