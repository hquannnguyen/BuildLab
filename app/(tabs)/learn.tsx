import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { theoryModules } from '../../src/domain/theory';
import {
  ActionRow,
  Button,
  Card,
  Chip,
  Glyph,
  Heading,
  Screen,
  SegmentedControl,
  Txt,
  styles,
  useColors,
} from '../../src/ui/kit';
import type { ChipTone } from '../../src/ui/kit';
import { getLessonVisual, getStageVisual } from '../../src/ui/partMedia';

type LearnTab = 'theory' | 'models' | 'guides';

const learnTabs: readonly { key: LearnTab; label: string }[] = [
  { key: 'theory', label: 'Lý thuyết' },
  { key: 'models', label: 'Mô hình 3D' },
  { key: 'guides', label: 'Tài liệu' },
];

const modelLessons = [
  {
    profile: 'standard',
    title: 'Bài 1 · PC học tập cơ bản',
    detail: '16 cụm linh kiện',
    chipLabel: 'Cơ bản',
    chipTone: 'success' as ChipTone,
    visual: getStageVisual('pc_cad'),
  },
  {
    profile: 'pro',
    title: 'Bài 2 · PC chi tiết cao + dây',
    detail: '22 cụm · dây nguồn & AIO',
    chipLabel: 'Chi tiết cao',
    chipTone: 'primary' as ChipTone,
    visual: getStageVisual('pc_exploded'),
  },
  {
    profile: 'lesson3',
    title: 'Bài 3 · PC đầy đủ & chú thích',
    detail: '17 chú thích Anh–Việt (GLB)',
    chipLabel: '17 chú thích',
    chipTone: 'info' as ChipTone,
    visual: getLessonVisual('case_glass'),
  },
  {
    profile: 'lesson4',
    title: 'Bài 4 · PC tản nước custom',
    detail: '12 cụm GLB · custom loop',
    chipLabel: 'Custom loop',
    chipTone: 'info' as ChipTone,
    visual: getLessonVisual('custom_loop'),
  },
] as const;

const guideItems = [
  {
    brand: 'INTEL',
    title: 'Intel LGA1700',
    detail: 'Hướng dẫn lắp CPU & tản nhiệt kèm hộp',
    icon: 'cpu-64-bit' as const,
  },
  {
    brand: 'MSI',
    title: 'MSI PRO B660M-A DDR4',
    detail: 'Sổ tay bo mạch: socket, DIMM A2/B2, M.2, chân JFP1',
    icon: 'expansion-card-variant' as const,
  },
  {
    brand: 'CORSAIR',
    title: 'Corsair 4000D Airflow',
    detail: 'Lắp bo mạch chủ, PSU và đi dây gọn trong vỏ máy',
    icon: 'desktop-tower' as const,
  },
  {
    brand: 'AMD',
    title: 'AMD Socket AM4',
    detail: 'Lắp CPU Ryzen & cơ chế chốt khóa ZIF',
    icon: 'chip' as const,
  },
] as const;

export default function LearnScreen() {
  const c = useColors();
  const router = useRouter();
  const [tab, setTab] = useState<LearnTab>('models');

  return (
    <Screen title="Học tập" detail="Lý thuyết → mô hình 3D → tài liệu hãng.">
      <SegmentedControl options={learnTabs} value={tab} onChange={setTab} />

      {tab === 'models' && (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            {modelLessons.map((item) => (
              <Pressable
                key={item.profile}
                accessibilityRole="button"
                accessibilityLabel={item.title}
                onPress={() => router.push({ pathname: '/pc3d', params: { profile: item.profile } })}
                style={({ pressed }) => ({
                  flexBasis: '47%',
                  flexGrow: 1,
                  backgroundColor: c.surface,
                  borderColor: c.line,
                  borderWidth: 1,
                  borderRadius: 16,
                  overflow: 'hidden',
                  opacity: pressed ? 0.8 : 1,
                })}
              >
                <View style={{ height: 112, backgroundColor: c.hero, position: 'relative' }}>
                  <Image
                    source={item.visual.source}
                    accessibilityLabel={item.visual.label}
                    resizeMode="cover"
                    style={{ width: '100%', height: '100%' }}
                  />
                  <View
                    style={{
                      position: 'absolute',
                      top: 8,
                      left: 8,
                      width: 30,
                      height: 30,
                      borderRadius: 15,
                      backgroundColor: c.surface,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Glyph name="cube-outline" size={17} color={c.primary} />
                  </View>
                </View>
                <View style={{ padding: 12, gap: 6 }}>
                  <Txt kind="button" style={{ fontSize: 15, lineHeight: 20 }}>
                    {item.title}
                  </Txt>
                  <Txt kind="small" color={c.muted}>
                    {item.detail}
                  </Txt>
                  <Chip tone={item.chipTone}>{item.chipLabel}</Chip>
                </View>
              </Pressable>
            ))}
          </View>

          <View style={styles.stack}>
            <Heading title="Công cụ thực hành" />
            <ActionRow
              icon="cube-scan"
              title="Khám phá bo mạch 3D"
              detail="Xoay bo mạch, chạm để tìm socket & khe RAM"
              onPress={() => router.push('/board')}
            />
            <ActionRow
              icon="wrench-outline"
              title="Kiểm tra rồi lắp ráp"
              detail="Sửa cấu hình mẫu rồi đặt từng linh kiện vào vỏ"
              onPress={() => router.push({ pathname: '/build/[id]', params: { id: 'new', example: 'memory' } })}
            />
            <ActionRow
              icon="file-document-outline"
              title="Tài liệu Intel · MSI · Corsair"
              detail="Hướng dẫn chính hãng và video theo từng linh kiện"
              onPress={() => router.push('/guides')}
            />
          </View>
        </>
      )}

      {tab === 'theory' && (
        <>
          <Card style={{ backgroundColor: c.hero, borderColor: c.hero, padding: 18, gap: 10 }}>
            <Txt kind="caption" color={c.heroText} style={{ textTransform: 'uppercase', letterSpacing: 0.6 }}>
              LÝ THUYẾT & QUY TRÌNH MSI
            </Txt>
            <Txt kind="title" color={c.onHero}>
              7 bài học phần cứng & Quizz 10 câu
            </Txt>
            <Txt kind="small" color={c.heroText}>
              Học cấu tạo bo mạch chủ, CPU, RAM, lưu trữ, nguồn kèm sơ đồ 4 giai đoạn và bài kiểm tra trắc nghiệm.
            </Txt>
            <Button
              variant="accent"
              fullWidth
              label="Mở toàn bộ Lý thuyết & Quizz"
              icon="school-outline"
              onPress={() => router.push('/theory')}
            />
          </Card>

          <View style={styles.stack}>
            <Heading title="Danh sách 7 bài học" />
            {theoryModules.map((mod) => (
              <ActionRow
                key={mod.id}
                icon="book-open-variant-outline"
                title={`Bài ${mod.order} · ${mod.title}`}
                detail={`${mod.subtitle} · ${mod.manualRef}`}
                trailing={<Chip tone="primary">{mod.quiz.length} câu</Chip>}
                onPress={() => router.push('/theory')}
              />
            ))}
          </View>
        </>
      )}

      {tab === 'guides' && (
        <>
          <View style={styles.stack}>
            {guideItems.map((g) => (
              <ActionRow
                key={g.brand}
                icon={g.icon}
                title={g.title}
                detail={g.detail}
                trailing={<Chip tone="info">{g.brand}</Chip>}
                onPress={() => router.push('/guides')}
              />
            ))}
          </View>
          <Button
            label="Mở kho Tài liệu & Video"
            icon="book-open-page-variant-outline"
            fullWidth
            onPress={() => router.push('/guides')}
          />
        </>
      )}
    </Screen>
  );
}
