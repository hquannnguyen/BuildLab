import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { PropsWithChildren } from 'react';
import { initialProgress, recordQuizScore } from '../domain/learning';
import type { Attempt, Build, Locale, Progress, QuizScore, ThemeMode } from '../domain/learning';
import { storage } from './persistence';

type ProgressContext = {
  state: Progress; ready: boolean; loadError: boolean; retry(): void;
  saveBuild(build: Build): Promise<void>;
  removeBuild(id: string): Promise<void>;
  saveAttempt(attempt: Attempt): Promise<void>;
  saveQuizScore(quizId: string, correct: number, total: number): Promise<void>;
  setActive(id: string): Promise<void>;
  setTheme(theme: ThemeMode): Promise<void>;
  setLocale(locale: Locale): Promise<void>;
};
const ProgressData = createContext<ProgressContext | null>(null);

export function ProgressProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState(initialProgress);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [revision, setRevision] = useState(0);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    let current = true;
    storage.load().then((data) => {
      if (current) { setState(data); setReady(true); }
    }).catch(() => { if (current) setLoadError(true); });
    return () => { current = false; };
  }, [revision]);

  const write = useCallback((mutation: () => Promise<void>, change: (value: Progress) => Progress) => {
    const operation = queue.current.then(async () => {
      await mutation();
      const next = change(stateRef.current);
      stateRef.current = next;
      setState(next);
    });
    queue.current = operation.catch(() => {});
    return operation;
  }, []);

  return <ProgressData.Provider value={{
    state, ready, loadError,
    retry: () => { setLoadError(false); setRevision((value) => value + 1); },
    saveBuild: (build) => write(() => storage.saveBuild(build), (value) => ({
      ...value, activeId: build.id, builds: [build, ...value.builds.filter((item) => item.id !== build.id)],
    })),
    removeBuild: (id) => write(() => storage.removeBuild(id), (value) => ({
      ...value, builds: value.builds.filter((item) => item.id !== id), activeId: value.activeId === id ? null : value.activeId,
    })),
    saveAttempt: (attempt) => write(() => storage.saveAttempt(attempt), (value) => (
      value.attempts.some((item) => item.scenarioId === attempt.scenarioId) ? value
        : { ...value, attempts: [...value.attempts, attempt] }
    )),
    saveQuizScore: (quizId, correct, total) => {
      // Computed inside the write queue so back-to-back submissions never read a stale attempt count.
      let entry: QuizScore | undefined;
      return write(
        async () => {
          entry = recordQuizScore(stateRef.current.quizScores, quizId, correct, total).entry;
          await storage.saveQuizScore(entry);
        },
        (value) => ({
          ...value,
          quizScores: recordQuizScore(value.quizScores, quizId, correct, total, entry?.updatedAt).nextScores,
        }),
      );
    },
    setActive: (id) => write(() => storage.setActive(id), (value) => ({ ...value, activeId: id })),
    setTheme: (theme) => write(() => storage.setTheme(theme), (value) => ({ ...value, theme })),
    setLocale: (locale) => write(() => storage.setLocale(locale), (value) => ({ ...value, locale })),
  }}>{children}</ProgressData.Provider>;
}

/** Read-only context for the 3D DOM component, which runs in its own web runtime without storage access. */
export function StaticProgressProvider({ theme, locale, children }: PropsWithChildren<{ theme: ThemeMode; locale: Locale }>) {
  const ignore = async () => {};
  return <ProgressData.Provider value={{
    state: { ...initialProgress, theme, locale }, ready: true, loadError: false, retry: () => {},
    saveBuild: ignore, removeBuild: ignore, saveAttempt: ignore, saveQuizScore: ignore,
    setActive: ignore, setTheme: ignore, setLocale: ignore,
  }}>{children}</ProgressData.Provider>;
}

export function useProgress() {
  const data = useContext(ProgressData);
  if (!data) throw new Error('ProgressProvider is required');
  return data;
}
