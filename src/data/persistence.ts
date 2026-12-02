import { initialProgress } from '../domain/learning';
import type { Progress } from '../domain/learning';
import type { Persistence } from './persistence.types';

const key = 'buildlab.progress.v1';

function read(): Progress {
  const saved = localStorage.getItem(key);
  return saved ? JSON.parse(saved) as Progress : initialProgress;
}

function write(change: (state: Progress) => Progress) {
  localStorage.setItem(key, JSON.stringify(change(read())));
}

export const storage: Persistence = {
  async load() { return read(); },
  async saveBuild(build) { write((state) => ({ ...state, activeId: build.id, builds: [build, ...state.builds.filter((item) => item.id !== build.id)] })); },
  async removeBuild(id) { write((state) => ({ ...state, activeId: state.activeId === id ? null : state.activeId, builds: state.builds.filter((item) => item.id !== id) })); },
  async saveAttempt(attempt) { write((state) => state.attempts.some((item) => item.scenarioId === attempt.scenarioId) ? state : { ...state, attempts: [...state.attempts, attempt] }); },
  async setActive(id) { write((state) => ({ ...state, activeId: id })); },
  async setTheme(theme) { write((state) => ({ ...state, theme })); },
};
