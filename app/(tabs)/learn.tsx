import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { useProgress } from '../../src/data/progress';
import { theoryModules } from '../../src/domain/theory';
import { useI18n } from '../../src/ui/i18n';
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

const guideItems = [
  {
    brand: 'INTEL',
    title: 'Intel LGA1700',
    detailVi: 'Hướng dẫn lắp CPU & tản nhiệt kèm hộp',
    detailEn: 'CPU & stock cooler installation manual',
    icon: 'cpu-64-bit' as const,
  },
  {
    brand: 'MSI',
    title: 'MSI PRO B660M-A DDR4',
    detailVi: 'Sổ tay bo mạch: socket, DIMM A2/B2, M.2, chân JFP1',
    detailEn: 'Motherboard manual: socket, DIMM A2/B2, M.2, JFP1 headers',
    icon: 'expansion-card-variant' as const,
  },
  {
    brand: 'CORSAIR',
    title: 'Corsair 4000D Airflow',
    detailVi: 'Lắp bo mạch chủ, PSU và đi dây gọn trong vỏ máy',
    detailEn: 'Chassis layout, PSU mounting & cable routing guide',
    icon: 'desktop-tower' as const,
  },
  {
    brand: 'AMD',
    title: 'AMD Socket AM4',
    detailVi: 'Lắp CPU Ryzen & cơ chế khóa ZIF',
    detailEn: 'Ryzen CPU placement & ZIF lever retention mechanism',
    icon: 'chip' as const,
  },
] as const;

export default function LearnScreen() {
  const c = useColors();
  const router = useRouter();
  const { state } = useProgress();
  const { t, isEn } = useI18n();
  const [tab, setTab] = useState<LearnTab>('models');
  const scoreById = new Map(state.quizScores.map((s) => [s.quizId, s]));

  const learnTabs: readonly { key: LearnTab; label: string }[] = [
    { key: 'theory', label: t('learn.segTheory') },
    { key: 'models', label: t('learn.segModels') },
    { key: 'guides', label: t('learn.segGuides') },
  ];

  const modelLessons = [
    {
      profile: 'standard',
      title: t('learn.lesson1Title'),
      detail: t('learn.lesson1Detail'),
      chipLabel: t('learn.lesson1Chip'),
      chipTone: 'success' as ChipTone,
      visual: getStageVisual('pc_cad'),
    },
    {
      profile: 'pro',
      title: t('learn.lesson2Title'),
      detail: t('learn.lesson2Detail'),
      chipLabel: t('learn.lesson2Chip'),
      chipTone: 'primary' as ChipTone,
      visual: getStageVisual('pc_exploded'),
    },
    {
      profile: 'lesson3',
      title: t('learn.lesson3Title'),
      detail: t('learn.lesson3Detail'),
      chipLabel: t('learn.lesson3Chip'),
      chipTone: 'info' as ChipTone,
      visual: getLessonVisual('case_glass'),
    },
    {
      profile: 'lesson4',
      title: t('learn.lesson4Title'),
      detail: t('learn.lesson4Detail'),
      chipLabel: t('learn.lesson4Chip'),
      chipTone: 'info' as ChipTone,
      visual: getLessonVisual('custom_loop'),
    },
  ] as const;

  return (
    <Screen title={t('learn.title')} detail={t('learn.detail')}>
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
            <Heading title={t('learn.toolsHeading')} />
            <ActionRow
              icon="cube-scan"
              title={t('learn.toolBoardTitle')}
              detail={t('learn.toolBoardDetail')}
              onPress={() => router.push('/board')}
            />
            <ActionRow
              icon="wrench-outline"
              title={t('learn.toolCheckTitle')}
              detail={t('learn.toolCheckDetail')}
              onPress={() => router.push({ pathname: '/build/[id]', params: { id: 'new', example: 'memory' } })}
            />
            <ActionRow
              icon="file-document-outline"
              title={t('learn.toolGuidesTitle')}
              detail={t('learn.toolGuidesDetail')}
              onPress={() => router.push('/guides')}
            />
          </View>
        </>
      )}

      {tab === 'theory' && (
        <>
          <Card style={{ backgroundColor: c.hero, borderColor: c.hero, padding: 18, gap: 10 }}>
            <Txt kind="caption" color={c.heroText} style={{ textTransform: 'uppercase', letterSpacing: 0.6 }}>
              {t('learn.theoryHeroEyebrow')}
            </Txt>
            <Txt kind="title" color={c.onHero}>
              {t('learn.theoryHeroTitle')}
            </Txt>
            <Txt kind="small" color={c.heroText}>
              {t('learn.theoryHeroDetail')}
            </Txt>
            <Button
              variant="accent"
              fullWidth
              label={t('learn.theoryOpenAll')}
              icon="school-outline"
              onPress={() => router.push('/theory')}
            />
          </Card>

          <View style={styles.stack}>
            <Heading title={t('learn.theoryListHeading')} />
            {theoryModules.map((mod) => {
              const saved = scoreById.get(mod.id);
              return (
                <ActionRow
                  key={mod.id}
                  icon="book-open-variant-outline"
                  title={`${isEn ? 'Lesson' : 'Bài'} ${mod.order} · ${mod.title}`}
                  detail={`${mod.subtitle} · ${mod.manualRef}`}
                  trailing={
                    <Chip tone={saved ? (saved.passed ? 'green' : 'warn') : 'primary'}>
                      {saved
                        ? saved.passed
                          ? t('quiz.passedShort', { correct: saved.correct, total: saved.total })
                          : t('quiz.failedShort', {
                              correct: saved.correct,
                              total: saved.total,
                              pct: saved.percentage,
                            })
                        : t('learn.theoryQuizCount', { count: mod.quiz.length })}
                    </Chip>
                  }
                  onPress={() => router.push({ pathname: '/theory', params: { lesson: mod.id } })}
                />
              );
            })}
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
                detail={isEn ? g.detailEn : g.detailVi}
                trailing={<Chip tone="info">{g.brand}</Chip>}
                onPress={() => router.push('/guides')}
              />
            ))}
          </View>
          <Button
            label={t('learn.guidesOpenAll')}
            icon="book-open-page-variant-outline"
            fullWidth
            onPress={() => router.push('/guides')}
          />
        </>
      )}
    </Screen>
  );
}
