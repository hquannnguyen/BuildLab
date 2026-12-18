import { openDatabaseAsync } from 'expo-sqlite';
import type { Selection } from '../domain/catalog';
import type { Build, Locale, QuizScore, StepId, ThemeMode } from '../domain/learning';
import type { Persistence } from './persistence.types';

type BuildRow = { id: string; name: string; selection: string; completed: string; updated_at: number };
type AttemptRow = { scenario_id: string; part_id: string; correct: number; created_at: number };
type QuizScoreRow = {
  quiz_id: string;
  correct: number;
  total: number;
  percentage: number;
  passed: number;
  best_percentage: number;
  attempts: number;
  updated_at: number;
};
type PreferencesRow = { active_id: string | null; theme: ThemeMode; locale?: Locale };

async function initialize() {
  const db = await openDatabaseAsync('buildlab.db');
  try {
    await db.execAsync('PRAGMA journal_mode = WAL;');
    await db.withExclusiveTransactionAsync(async (transaction) => {
      await transaction.execAsync(`
        CREATE TABLE IF NOT EXISTS builds (
          id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, selection TEXT NOT NULL,
          completed TEXT NOT NULL, updated_at INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS first_attempts (
          scenario_id TEXT PRIMARY KEY NOT NULL, part_id TEXT NOT NULL,
          correct INTEGER NOT NULL CHECK (correct IN (0,1)), created_at INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS quiz_scores (
          quiz_id TEXT PRIMARY KEY NOT NULL,
          correct INTEGER NOT NULL,
          total INTEGER NOT NULL,
          percentage INTEGER NOT NULL,
          passed INTEGER NOT NULL CHECK (passed IN (0,1)),
          best_percentage INTEGER NOT NULL,
          attempts INTEGER NOT NULL,
          updated_at INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS preferences (
          id INTEGER PRIMARY KEY CHECK (id = 1), active_id TEXT,
          theme TEXT NOT NULL CHECK (theme IN ('light','dark')),
          locale TEXT NOT NULL DEFAULT 'vi' CHECK (locale IN ('vi','en'))
        );
      `);
      const cols = await transaction.getAllAsync<{ name: string }>('PRAGMA table_info(preferences)');
      if (!cols.some((col) => col.name === 'locale')) {
        await transaction.execAsync("ALTER TABLE preferences ADD COLUMN locale TEXT NOT NULL DEFAULT 'vi';");
      }
      await transaction.execAsync(
        "INSERT OR IGNORE INTO preferences (id, active_id, theme, locale) VALUES (1, NULL, 'light', 'vi');",
      );
    });
    return db;
  } catch (error) {
    await db.closeAsync();
    throw error;
  }
}

let connection: ReturnType<typeof initialize> | undefined;
function database() {
  connection ??= initialize().catch((error: unknown) => { connection = undefined; throw error; });
  return connection;
}

export const storage: Persistence = {
  async load() {
    const db = await database();
    const rows = await db.getAllAsync<BuildRow>('SELECT * FROM builds ORDER BY updated_at DESC');
    const attemptRows = await db.getAllAsync<AttemptRow>('SELECT * FROM first_attempts ORDER BY created_at');
    const quizRows = await db.getAllAsync<QuizScoreRow>('SELECT * FROM quiz_scores ORDER BY updated_at DESC');
    const preferences = await db.getFirstAsync<PreferencesRow>(
      'SELECT active_id, theme, locale FROM preferences WHERE id = 1',
    );
    return {
      builds: rows.map((row): Build => ({
        id: row.id, name: row.name, selection: JSON.parse(row.selection) as Selection,
        completed: JSON.parse(row.completed) as StepId[], updatedAt: row.updated_at,
      })),
      attempts: attemptRows.map((row) => ({
        scenarioId: row.scenario_id, partId: row.part_id, correct: row.correct === 1, createdAt: row.created_at,
      })),
      quizScores: quizRows.map((row): QuizScore => ({
        quizId: row.quiz_id,
        correct: row.correct,
        total: row.total,
        percentage: row.percentage,
        passed: row.passed === 1,
        bestPercentage: row.best_percentage,
        attempts: row.attempts,
        updatedAt: row.updated_at,
      })),
      theme: preferences?.theme ?? 'light',
      locale: preferences?.locale === 'en' ? 'en' : 'vi',
      activeId: preferences?.active_id ?? null,
    };
  },
  async saveBuild(build) {
    const db = await database();
    await db.withExclusiveTransactionAsync(async (transaction) => {
      await transaction.runAsync(`
        INSERT INTO builds (id, name, selection, completed, updated_at) VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET name=excluded.name, selection=excluded.selection,
          completed=excluded.completed, updated_at=excluded.updated_at
      `, build.id, build.name, JSON.stringify(build.selection), JSON.stringify(build.completed), build.updatedAt);
      await transaction.runAsync('UPDATE preferences SET active_id = ? WHERE id = 1', build.id);
    });
  },
  async removeBuild(id) {
    const db = await database();
    await db.withExclusiveTransactionAsync(async (transaction) => {
      await transaction.runAsync('DELETE FROM builds WHERE id = ?', id);
      await transaction.runAsync('UPDATE preferences SET active_id = NULL WHERE id = 1 AND active_id = ?', id);
    });
  },
  async saveAttempt(attempt) {
    const db = await database();
    await db.runAsync('INSERT OR IGNORE INTO first_attempts VALUES (?, ?, ?, ?)',
      attempt.scenarioId, attempt.partId, Number(attempt.correct), attempt.createdAt);
  },
  async saveQuizScore(score) {
    const db = await database();
    await db.runAsync(
      `INSERT INTO quiz_scores (quiz_id, correct, total, percentage, passed, best_percentage, attempts, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(quiz_id) DO UPDATE SET
         correct=excluded.correct,
         total=excluded.total,
         percentage=excluded.percentage,
         passed=excluded.passed,
         best_percentage=excluded.best_percentage,
         attempts=excluded.attempts,
         updated_at=excluded.updated_at`,
      score.quizId,
      score.correct,
      score.total,
      score.percentage,
      Number(score.passed),
      score.bestPercentage,
      score.attempts,
      score.updatedAt,
    );
  },
  async setActive(id) {
    const db = await database();
    await db.runAsync('UPDATE preferences SET active_id = ? WHERE id = 1', id);
  },
  async setTheme(theme) {
    const db = await database();
    await db.runAsync('UPDATE preferences SET theme = ? WHERE id = 1', theme);
  },
  async setLocale(locale) {
    const db = await database();
    await db.runAsync('UPDATE preferences SET locale = ? WHERE id = 1', locale);
  },
};
