import { useRouter } from 'expo-router';
import { Image, Pressable, View, useWindowDimensions } from 'react-native';
import { useProgress } from '../../src/data/progress';
import { allCatalogParts, catalogCategories, catalogCategoryInfo } from '../../src/domain/catalog';
import { accuracy, canAssemble, resumeStep, steps } from '../../src/domain/learning';
import { ActionRow, Button, Card, Glyph, Heading, IconButton, Screen, Txt, styles, useColors } from '../../src/ui/kit';

export default function Home() {
  const router = useRouter();
  const { state } = useProgress();
  const c = useColors();
  const { width } = useWindowDimensions();
  const active = state.builds.find((build) => build.id === state.activeId);
  const score = accuracy(state.attempts);
  const step = active ? resumeStep(active.completed) : undefined;
  const newBuild = () => router.push({ pathname: '/build/[id]', params: { id: 'new' } });
  return <Screen>
    <View style={styles.spread}>
      <View style={styles.row}>
        <View
          style={{
            width: 52,
            height: 52,
            borderRadius: 14,
            backgroundColor: '#FFFFFF',
            borderWidth: 1,
            borderColor: c.line,
            padding: 3,
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}
        >
          <Image
            source={require('../../assets/logo-buildlab.png')}
            accessibilityLabel="Logo BuildLab"
            resizeMode="contain"
            style={{ width: '100%', height: '100%' }}
          />
        </View>
        <View><Txt kind="heading">BuildLab</Txt><Txt kind="small">Xưởng học lắp máy tính</Txt></View>
      </View>
      <View style={styles.row}>
        <IconButton icon="robot-outline" label="Hỏi Trợ giảng AI" onPress={() => router.push('/chat')} />
        <IconButton icon="cog-outline" label="Cài đặt" onPress={() => router.push('/settings')} />
      </View>
    </View>

    <View style={{ backgroundColor: c.hero, borderRadius: 23, padding: 21, minHeight: 236, justifyContent: 'space-between', overflow: 'hidden' }}>
      <Image source={require('../../assets/hero-board.png')} resizeMode="contain"
        style={{ position: 'absolute', width: width < 400 ? '59%' : '57%', height: '100%', right: -11, top: 15, opacity: .96 }} />
      <View style={{ width: width < 380 ? '70%' : '62%', gap: 8 }}>
        <Txt kind="title" color="#F0FCF2" style={{ fontSize: 30, lineHeight: 34 }}>Tự lắp chiếc PC đầu tiên</Txt>
        <Txt kind="small" color={c.heroText} style={{ maxWidth: 185 }}>Chọn linh kiện, tìm lỗi tương thích và thực hành lắp ráp.</Txt>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Tạo cấu hình" onPress={newBuild} style={({ pressed }) => [{
        marginTop: 17, backgroundColor: c.accent, paddingHorizontal: 14, minHeight: 47, borderRadius: 11,
        alignSelf: 'flex-start', opacity: pressed ? .75 : 1,
      }, styles.row]}>
        <Glyph name="plus" color="#163B2B" size={21} /><Txt kind="button" color="#163B2B">Tạo cấu hình</Txt>
      </Pressable>
    </View>

    {active && <Card style={styles.group}>
      <View style={styles.spread}><Txt kind="heading">Tiếp tục cấu hình</Txt><Glyph name="progress-wrench" color={c.primary} /></View>
      <View><Txt kind="button">{active.name}</Txt><Txt kind="small">
        {canAssemble(active.selection) ? (step ? `${active.completed.length}/${steps.length} bước · ${step.title}` : 'Đã hoàn thành hướng dẫn') : 'Cần hoàn thiện cấu hình'}
      </Txt></View>
      <Button label={canAssemble(active.selection) ? 'Tiếp tục lắp ráp' : 'Mở cấu hình'} icon="arrow-right" onPress={() =>
        canAssemble(active.selection) ? router.push({ pathname: '/assembly/[id]', params: { id: active.id, step: step?.id ?? '' } })
          : router.push({ pathname: '/build/[id]', params: { id: active.id } })} />
    </Card>}

    <View style={styles.stack}>
      <Heading title="Linh kiện" action={<Pressable onPress={() => router.push('/catalog')} accessibilityRole="link">
        <Txt kind="small" color={c.primary} style={{ fontWeight: '800', paddingVertical: 10 }}>Xem danh mục</Txt>
      </Pressable>} />
      <View style={[styles.wrap, { gap: 7 }]}>
        {catalogCategories.map((key) => <Pressable key={key} accessibilityRole="button" accessibilityLabel={catalogCategoryInfo[key].label}
          onPress={() => router.push({ pathname: '/catalog', params: { category: key } })}
          style={({ pressed }) => [{ flexBasis: '28%', flexGrow: 1, alignItems: 'center',
            backgroundColor: c.surface, borderColor: c.line, borderWidth: 1, borderRadius: 12,
            paddingVertical: 11, paddingHorizontal: 2, gap: 5, opacity: pressed ? .68 : 1 }]}>
          <Glyph name={catalogCategoryInfo[key].icon} color={c.primary} size={22} />
          <Txt kind="small" style={{ fontSize: 11, fontWeight: '700' }}>{catalogCategoryInfo[key].short}</Txt>
        </Pressable>)}
      </View>
    </View>

    <View style={styles.stack}>
      <Heading title="Thực hành" />
      <ActionRow icon="robot-outline" title="Hỏi đáp Trợ giảng AI (Chatbot)" detail="Hỏi tự do về linh kiện, lỗi C01–C03, thứ tự lắp & Bài 3/4 ngay cả khi offline."
        onPress={() => router.push('/chat')} />
      <ActionRow icon="school-outline" title="Học lý thuyết, sơ đồ & Quizz" detail="Lý thuyết 7 linh kiện có ảnh thật, sơ đồ quy trình chuẩn và bài quizz 10 câu."
        onPress={() => router.push('/theory')} />
      <ActionRow icon="cube-outline" title="Mô hình Desktop PC 3D" detail="4 bài 3D: Cơ bản (16), Chi tiết (22), Bài 3 (17 chú thích) & Bài 4 (Tản nước)."
        onPress={() => router.push('/pc3d')} />
      <ActionRow icon="monitor-screenshot" title="Bài 3: Thực hành PC Đầy đủ (17 chú thích)" detail="Mô hình 3D computer_parts.glb kèm 17 chú thích song ngữ Anh–Việt & lắp từng bước."
        onPress={() => router.push({ pathname: '/pc3d', params: { profile: 'lesson3' } })} />
      <ActionRow icon="water-pump" title="Bài 4: PC Gaming Tản nước Custom (GLB)" detail="Mô hình dream_computer_setup.glb với RTX 2080 Ti, 4x RAM, tản nước ống cứng & 6 quạt."
        onPress={() => router.push({ pathname: '/pc3d', params: { profile: 'lesson4' } })} />
      <ActionRow icon="wrench-outline" title="Kiểm tra rồi lắp ráp 3D" detail="Sửa cấu hình mẫu, sau đó đặt từng linh kiện vào vị trí."
        onPress={() => router.push({ pathname: '/build/[id]', params: { id: 'new', example: 'memory' } })} />
      <ActionRow icon="cube-scan" title="Khám phá bo mạch 3D" detail="Xoay bo mạch và tìm đúng socket hoặc khe." onPress={() => router.push('/board')} />
      <ActionRow icon="clipboard-check-outline" title="Luyện tập tìm lỗi" detail={score.total ? `Đúng lần đầu ${score.correct}/${score.total} bài` : 'Ba bài tập về CPU, RAM và lưu trữ.'}
        onPress={() => router.push('/practice')} />
      <ActionRow icon="book-open-page-variant-outline" title="Tài liệu lắp ráp" detail="Hướng dẫn Intel, MSI và Corsair theo từng linh kiện."
        onPress={() => router.push('/guides')} />
    </View>
    <Txt kind="small">{allCatalogParts.length} linh kiện mẫu phục vụ học tập</Txt>
  </Screen>;
}
