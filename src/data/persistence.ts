import { initialProgress } from '../domain/learning.ts';
import type { Progress } from '../domain/learning';
import type { Persistence } from './persistence.types';

const key = 'buildlab.progress.v1';

function read(): Progress {
  const saved = localStorage.getItem(key);
  if (!saved) return initialProgress;
  const parsed = JSON.parse(saved) as Partial<Progress>;
  return {
    ...initialProgress,
    ...parsed,
    quizScores: Array.isArray(parsed.quizScores) ? parsed.quizScores : [],
    locale: parsed.locale === 'en' ? 'en' : 'vi',
  };
}

function write(change: (state: Progress) => Progress) {
  localStorage.setItem(key, JSON.stringify(change(read())));
}

export const storage: Persistence = {
  async load() { return read(); },
  async saveBuild(build) { write((state) => ({ ...state, activeId: build.id, builds: [build, ...state.builds.filter((item) => item.id !== build.id)] })); },
  async removeBuild(id) { write((state) => ({ ...state, activeId: state.activeId === id ? null : state.activeId, builds: state.builds.filter((item) => item.id !== id) })); },
  async saveAttempt(attempt) { write((state) => state.attempts.some((item) => item.scenarioId === attempt.scenarioId) ? state : { ...state, attempts: [...state.attempts, attempt] }); },
  async saveQuizScore(score) {
    write((state) => ({
      ...state,
      quizScores: [...state.quizScores.filter((item) => item.quizId !== score.quizId), score],
    }));
  },
  async setActive(id) { write((state) => ({ ...state, activeId: id })); },
  async setTheme(theme) { write((state) => ({ ...state, theme })); },
  async setLocale(locale) { write((state) => ({ ...state, locale })); },
};
