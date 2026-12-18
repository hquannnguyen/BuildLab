import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { initialProgress } from '../src/domain/learning.ts';
import type { Attempt, Build } from '../src/domain/learning.ts';

const memory = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => { memory.set(key, value); },
  removeItem: (key: string) => { memory.delete(key); },
};
const { storage } = await import('../src/data/persistence.ts');
const key = 'buildlab.progress.v1';

const build = (id: string, updatedAt = 1): Build => ({
  id, name: `PC ${id}`, selection: { cpu: 'CPU_I5_13400', board: 'BOARD_MSI_B660M' }, completed: ['S01'], updatedAt,
});
const attempt = (scenarioId: string, correct: boolean): Attempt => ({ scenarioId, partId: 'RAM_D4', correct, createdAt: 1 });

beforeEach(() => memory.clear());

test('an empty store loads the initial progress', async () => {
  assert.deepEqual(await storage.load(), initialProgress);
});

test('saveBuild upserts, moves the build to the front and marks it active', async () => {
  await storage.saveBuild(build('a'));
  await storage.saveBuild(build('b'));
  await storage.saveBuild({ ...build('a'), name: 'Renamed', updatedAt: 2 });
  const state = await storage.load();
  assert.deepEqual(state.builds.map((item) => item.id), ['a', 'b']);
  assert.equal(state.builds[0].name, 'Renamed');
  assert.equal(state.activeId, 'a');
});

test('removeBuild clears the active id only when it was the removed build', async () => {
  await storage.saveBuild(build('a'));
  await storage.saveBuild(build('b'));
  await storage.removeBuild('a');
  assert.equal((await storage.load()).activeId, 'b');
  await storage.removeBuild('b');
  const state = await storage.load();
  assert.equal(state.activeId, null);
  assert.deepEqual(state.builds, []);
});

test('only the first attempt per scenario is kept', async () => {
  await storage.saveAttempt(attempt('memory', false));
  await storage.saveAttempt(attempt('memory', true));
  await storage.saveAttempt(attempt('socket', true));
  const { attempts } = await storage.load();
  assert.deepEqual(attempts.map((item) => [item.scenarioId, item.correct]), [['memory', false], ['socket', true]]);
});

test('quiz scores replace per quiz and preferences persist', async () => {
  const score = (quizId: string, percentage: number) => ({
    quizId, correct: percentage / 10, total: 10, percentage, passed: percentage >= 70, bestPercentage: percentage, attempts: 1, updatedAt: 1,
  });
  await storage.saveQuizScore(score('final', 50));
  await storage.saveQuizScore(score('final', 90));
  await storage.saveQuizScore(score('lesson-1', 80));
  await storage.setTheme('dark');
  await storage.setLocale('en');
  await storage.setActive('b');
  const state = await storage.load();
  assert.deepEqual(state.quizScores.map((item) => [item.quizId, item.percentage]), [['final', 90], ['lesson-1', 80]]);
  assert.equal(state.theme, 'dark');
  assert.equal(state.locale, 'en');
  assert.equal(state.activeId, 'b');
});

test('older saves without quiz scores or with an unknown locale are normalised', async () => {
  memory.set(key, JSON.stringify({ builds: [], attempts: [], theme: 'light', locale: 'fr', activeId: null }));
  const state = await storage.load();
  assert.deepEqual(state.quizScores, []);
  assert.equal(state.locale, 'vi');
});

test('corrupt storage rejects so the app can show its retry screen', async () => {
  memory.set(key, '{not json');
  await assert.rejects(() => storage.load());
});
