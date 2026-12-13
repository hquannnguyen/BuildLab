import { useRouter } from 'expo-router';
import { Image, Pressable, View, useWindowDimensions } from 'react-native';
import { useProgress } from '../../src/data/progress';
import { allCatalogParts } from '../../src/domain/catalog';
import { accuracy, canAssemble, resumeStep, scenarios, steps } from '../../src/domain/learning';
import { theoryModules } from '../../src/domain/theory';
import { useI18n } from '../../src/ui/i18n';
import {
  ActionRow,
  Button,
  Chip,
  Glyph,
  Heading,
  IconButton,
  ProgressBar,
  Screen,
  Txt,
  styles,
  useColors,
} from '../../src/ui/kit';
import type { IconName } from '../../src/ui/kit';

export default function Home() {
  const router = useRouter();
  const { state } = useProgress();
  const { t, stepTitle } = useI18n();
  const c = useColors();
  const { width } = useWindowDimensions();

  const active = state.builds.find((build) => build.id === state.activeId);
  const score = accuracy(state.attempts);
  const step = active ? resumeStep(active.completed) : undefined;
  const activeReady = active ? canAssemble(active.selection) : false;
  const completedCount = active?.completed.length ?? 0;
  const pct = active ? Math.round((completedCount / steps.length) * 100) : 0;

  const quickItems: readonly {
    title: string;
    detail: string;
    icon: IconName;
    tintBg: string;
    tintColor: string;
    onPress: () => void;
  }[] = [
    {
      title: t('home.quickCreateTitle'),
      detail: t('home.quickCreateDetail'),
      icon: 'plus',
      tintBg: c.primarySoft,
      tintColor: c.primary,
      onPress: () => router.push({ pathname: '/build/[id]', params: { id: 'new' } }),
    },
    {
      title: t('home.quickCatalogTitle'),
      detail: t('home.quickCatalogDetail', { count: allCatalogParts.length }),
      icon: 'cpu-64-bit',
      tintBg: c.primarySoft,
      tintColor: c.primary,
      onPress: () => router.push('/catalog'),
    },
    {
      title: t('home.quickPracticeTitle'),
      detail: t('home.quickPracticeDetail', { count: scenarios.length }),
      icon: 'target',
      tintBg: c.accentSoft,
      tintColor: c.accent,
      onPress: () => router.push('/practice'),
    },
    {
      title: t('home.quick3dTitle'),
      detail: t('home.quick3dDetail'),
      icon: 'cube-outline',
      tintBg: c.primarySoft,
      tintColor: c.primary,
      onPress: () => router.push('/learn'),
    },
  ];

  const statItems: readonly {
    value: string;
    label: string;
    icon: IconName;
    color: string;
    onPress: () => void;
  }[] = [
    {
      value: t('home.statTheoryValue', { count: theoryModules.length }),
      label: t('home.statTheory'),
      icon: 'book-open-variant-outline',
      color: c.primary,
      onPress: () => router.push('/theory'),
    },
    {
      value: score.percentage === null ? '0%' : `${score.percentage}%`,
      label: t('home.statAccuracy'),
      icon: 'trophy-outline',
      color: c.accent,
      onPress: () => router.push('/practice'),
    },
    {
      value: String(state.builds.length),
      label: t('home.statSaved'),
      icon: 'layers-outline',
      color: c.info,
      onPress: () => router.push('/builds'),
    },
  ];

  return (
    <Screen>
      {/* Top Bar */}
      <View style={styles.spread}>
        <View style={styles.row}>
          <View
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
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
          <View>
            <Txt kind="small" color={c.muted}>
              {t('home.welcome')}
            </Txt>
            <Txt kind="title" style={{ fontSize: 21, lineHeight: 26 }}>
              BuildLab
            </Txt>
          </View>
        </View>
        <IconButton icon="cog-outline" label={t('settings.title')} onPress={() => router.push('/settings')} />
      </View>

      {/* Hero Continue Card */}
      <View
        style={{
          backgroundColor: c.hero,
          borderRadius: 22,
          padding: 20,
          gap: 14,
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        <Image
          source={require('../../assets/hero-board.png')}
          resizeMode="contain"
          style={{
            position: 'absolute',
            width: width < 400 ? '48%' : '42%',
            height: 150,
            right: -12,
            top: -4,
            opacity: 0.9,
          }}
        />

        {active ? (
          <>
            <View style={{ gap: 8, paddingRight: width < 400 ? 110 : 140 }}>
              <Txt kind="caption" color={c.heroText} style={{ textTransform: 'uppercase', letterSpacing: 0.7 }}>
                {t('home.inProgress')}
              </Txt>
              <Txt kind="title" color={c.onHero} style={{ fontSize: 22, lineHeight: 28 }}>
                {active.name}
              </Txt>
              <View style={styles.wrap}>
                <Chip tone="primary" icon="creation">
                  {t('home.stepBadge', { current: Math.min(completedCount + 1, steps.length), total: steps.length })}
                </Chip>
                <Chip tone={activeReady ? 'success' : 'warn'}>
                  {activeReady ? t('home.readyToBuild') : t('home.needsCheck')}
                </Chip>
              </View>
            </View>

            <View style={{ gap: 6 }}>
              <View style={styles.spread}>
                <Txt kind="small" color={c.heroText} style={{ flexShrink: 1 }}>
                  {activeReady
                    ? step
                      ? t('home.nextStep', { id: step.id, title: stepTitle(step.id) })
                      : t('home.completedAllSteps')
                    : t('home.finishConfigPrompt')}
                </Txt>
                <Txt kind="mono" color={c.onHero}>
                  {`${pct}%`}
                </Txt>
              </View>
              <ProgressBar value={pct} max={100} color="#5EEAD4" trackColor="rgba(255,255,255,0.16)" />
            </View>

            <Button
              variant="accent"
              fullWidth
              icon="arrow-right"
              label={activeReady ? t('home.continueAssembly') : t('home.openBuild')}
              onPress={() =>
                activeReady
                  ? router.push({ pathname: '/assembly/[id]', params: { id: active.id, step: step?.id ?? '' } })
                  : router.push({ pathname: '/build/[id]', params: { id: active.id } })
              }
            />
          </>
        ) : (
          <>
            <View style={{ gap: 8, paddingRight: width < 400 ? 100 : 140 }}>
              <Txt kind="caption" color={c.heroText} style={{ textTransform: 'uppercase', letterSpacing: 0.7 }}>
                {t('home.getStarted')}
              </Txt>
              <Txt kind="display" color={c.onHero} style={{ fontSize: 26, lineHeight: 32 }}>
                {t('home.heroTitle')}
              </Txt>
              <Txt kind="small" color={c.heroText}>
                {t('home.heroSubtitle')}
              </Txt>
            </View>

            <Button
              variant="accent"
              fullWidth
              icon="plus"
              label={t('home.createBuild')}
              onPress={() => router.push({ pathname: '/build/[id]', params: { id: 'new' } })}
            />
          </>
        )}
      </View>

      {/* Quick Actions 2x2 Grid */}
      <View style={styles.stack}>
        <Heading title={t('home.quickStart')} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {quickItems.map((item) => (
            <Pressable
              key={item.title}
              accessibilityRole="button"
              accessibilityLabel={item.title}
              onPress={item.onPress}
              style={({ pressed }) => ({
                flexBasis: '47%',
                flexGrow: 1,
                backgroundColor: c.surface,
                borderColor: c.line,
                borderWidth: 1,
                borderRadius: 16,
                padding: 14,
                gap: 10,
                opacity: pressed ? 0.78 : 1,
              })}
            >
              <View
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 12,
                  backgroundColor: item.tintBg,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Glyph name={item.icon} color={item.tintColor} size={22} />
              </View>
              <View style={{ gap: 2 }}>
                <Txt kind="button" style={{ fontSize: 15, lineHeight: 21 }}>
                  {item.title}
                </Txt>
                <Txt kind="small" color={c.muted}>
                  {item.detail}
                </Txt>
              </View>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Progress Row */}
      <View style={styles.stack}>
        <Heading title={t('home.yourProgress')} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {statItems.map((stat) => (
            <Pressable
              key={stat.label}
              accessibilityRole="button"
              accessibilityLabel={stat.label}
              onPress={stat.onPress}
              style={({ pressed }) => ({
                flex: 1,
                backgroundColor: c.surface,
                borderColor: c.line,
                borderWidth: 1,
                borderRadius: 16,
                padding: 12,
                gap: 6,
                opacity: pressed ? 0.78 : 1,
              })}
            >
              <Glyph name={stat.icon} color={stat.color} size={20} />
              <Txt kind="title" style={{ fontSize: 22, lineHeight: 28 }}>
                {stat.value}
              </Txt>
              <Txt kind="caption" color={c.muted}>
                {stat.label}
              </Txt>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Learning Roadmap */}
      <View style={styles.stack}>
        <Heading
          title={t('home.learnPractice')}
          action={
            <Pressable onPress={() => router.push('/learn')} accessibilityRole="link">
              <Txt kind="small" color={c.primary} style={{ fontWeight: '700', paddingVertical: 6 }}>
                {t('home.viewAll')}
              </Txt>
            </Pressable>
          }
        />
        <ActionRow
          icon="book-open-variant-outline"
          title={t('home.cardTheoryTitle')}
          detail={t('home.cardTheoryDetail')}
          trailing={<Chip tone="primary">{t('home.cardTheoryChip', { count: theoryModules.length })}</Chip>}
          onPress={() => router.push('/theory')}
        />
        <ActionRow
          accent
          icon="play-circle-outline"
          title={t('home.card3dTitle')}
          detail={t('home.card3dDetail')}
          trailing={<Chip tone="info">{t('home.card3dChip')}</Chip>}
          onPress={() => router.push('/pc3d')}
        />
        <ActionRow
          icon="cube-scan"
          title={t('home.cardBoardTitle')}
          detail={t('home.cardBoardDetail')}
          trailing={<Chip tone="neutral">{t('home.cardBoardChip')}</Chip>}
          onPress={() => router.push('/board')}
        />
      </View>
    </Screen>
  );
}
