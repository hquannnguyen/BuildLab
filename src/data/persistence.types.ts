import type { Attempt, Build, Locale, Progress, QuizScore, ThemeMode } from '../domain/learning';

export interface Persistence {
  load(): Promise<Progress>;
  saveBuild(build: Build): Promise<void>;
  removeBuild(id: string): Promise<void>;
  saveAttempt(attempt: Attempt): Promise<void>;
  saveQuizScore(score: QuizScore): Promise<void>;
  setActive(id: string): Promise<void>;
  setTheme(theme: ThemeMode): Promise<void>;
  setLocale(locale: Locale): Promise<void>;
}
