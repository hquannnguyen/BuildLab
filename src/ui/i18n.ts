import { useProgress } from '../data/progress';
import {
  categoryLabel,
  categoryShort,
  presetLabel,
  ruleLabel,
  scenarioDifficulty,
  scenarioPrompt,
  scenarioTitle,
  stepTitle,
  t,
} from '../domain/i18n';
import type { TranslationKey } from '../domain/i18n';

export function useI18n() {
  const { state } = useProgress();
  const locale = state.locale ?? 'vi';

  return {
    locale,
    isEn: locale === 'en',
    t: (key: TranslationKey, params?: Record<string, string | number>) => t(locale, key, params),
    categoryLabel: (category: Parameters<typeof categoryLabel>[1]) => categoryLabel(locale, category),
    categoryShort: (category: Parameters<typeof categoryShort>[1]) => categoryShort(locale, category),
    ruleLabel: (ruleId: Parameters<typeof ruleLabel>[1]) => ruleLabel(locale, ruleId),
    stepTitle: (stepId: Parameters<typeof stepTitle>[1]) => stepTitle(locale, stepId),
    scenarioTitle: (scenarioId: string) => scenarioTitle(locale, scenarioId),
    scenarioPrompt: (scenarioId: string) => scenarioPrompt(locale, scenarioId),
    scenarioDifficulty: (difficulty: string) => scenarioDifficulty(locale, difficulty),
    presetLabel: (presetId: string) => presetLabel(locale, presetId),
  };
}
