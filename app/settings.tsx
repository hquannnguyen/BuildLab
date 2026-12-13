import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useProgress } from '../src/data/progress';
import type { Locale, ThemeMode } from '../src/domain/learning';
import { useI18n } from '../src/ui/i18n';
import {
  ActionRow,
  Card,
  Chip,
  ErrorText,
  Screen,
  SegmentedControl,
  Txt,
  styles,
  useColors,
} from '../src/ui/kit';

const languageOptions: readonly { key: Locale; label: string }[] = [
  { key: 'vi', label: 'Tiếng Việt' },
  { key: 'en', label: 'English' },
];

export default function Settings() {
  const { state, setTheme, setLocale } = useProgress();
  const { t, locale } = useI18n();
  const [themeError, setThemeError] = useState(false);
  const [langError, setLangError] = useState(false);
  const router = useRouter();
  const c = useColors();

  const themeOptions: readonly { key: ThemeMode; label: string }[] = [
    { key: 'light', label: t('settings.light') },
    { key: 'dark', label: t('settings.dark') },
  ];

  function handleTheme(next: ThemeMode) {
    setThemeError(false);
    void setTheme(next).catch(() => setThemeError(true));
  }

  function handleLanguage(next: Locale) {
    setLangError(false);
    void setLocale(next).catch(() => setLangError(true));
  }

  return (
    <Screen back title={t('settings.title')}>
      <View style={styles.stack}>
        <Txt kind="caption" color={c.muted} style={{ textTransform: 'uppercase', letterSpacing: 0.6 }}>
          {t('settings.appearance')}
        </Txt>
        <Card style={styles.group}>
          <View style={styles.spread}>
            <View style={styles.flex}>
              <Txt kind="heading">{t('settings.themeTitle')}</Txt>
              <Txt kind="small">{t('settings.themeHint')}</Txt>
            </View>
            <Chip tone="primary">{state.theme === 'dark' ? t('settings.dark') : t('settings.light')}</Chip>
          </View>
          <SegmentedControl options={themeOptions} value={state.theme} onChange={handleTheme} />
          {themeError ? <ErrorText>{t('settings.themeError')}</ErrorText> : null}
        </Card>
      </View>

      <View style={styles.stack}>
        <Txt kind="caption" color={c.muted} style={{ textTransform: 'uppercase', letterSpacing: 0.6 }}>
          {t('settings.languageSection')}
        </Txt>
        <Card style={styles.group}>
          <View style={styles.spread}>
            <View style={styles.flex}>
              <Txt kind="heading">{t('settings.languageTitle')}</Txt>
              <Txt kind="small">{t('settings.languageHint')}</Txt>
            </View>
            <Chip tone="info">{locale === 'en' ? 'English' : 'Tiếng Việt'}</Chip>
          </View>
          <SegmentedControl options={languageOptions} value={locale} onChange={handleLanguage} />
          {langError ? <ErrorText>{t('settings.languageError')}</ErrorText> : null}
        </Card>
      </View>

      <View style={styles.stack}>
        <Txt kind="caption" color={c.muted} style={{ textTransform: 'uppercase', letterSpacing: 0.6 }}>
          {t('settings.about')}
        </Txt>
        <ActionRow
          icon="book-open-page-variant-outline"
          title={t('settings.creditsTitle')}
          detail={t('settings.creditsDetail')}
          onPress={() => router.push('/guides')}
        />
        <Card>
          <View style={styles.spread}>
            <Txt kind="button">{t('settings.versionTitle')}</Txt>
            <Txt kind="mono" color={c.primary}>
              {t('settings.versionValue')}
            </Txt>
          </View>
        </Card>
      </View>
    </Screen>
  );
}
