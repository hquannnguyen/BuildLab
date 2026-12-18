import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { recordQuizScore } from '../src/domain/learning.ts';
import {
  assemblyProcessSteps,
  gradeQuestions,
  gradeTheoryQuiz,
  theoryModuleById,
  theoryModules,
  theoryQuiz,
} from '../src/domain/theory.ts';

const msiFileMap: Record<string, string> = {
  msi_overview: 'overview.png',
  msi_cpu: 'cpu_lga1700.png',
  msi_dimm: 'dimm.png',
  msi_pcie: 'pcie_jfp1.png',
  msi_m2: 'm2_install.png',
  msi_sata: 'sata_ports.png',
  msi_power: 'power_pins.png',
  msi_fan: 'fan_pwm_dc.png',
};

test('theory modules cover 7 hardware areas with MSI diagrams, videos, and mini-quizzes', () => {
  const creditsPath = path.resolve(process.cwd(), 'assets/photos/credits.json');
  const credits = JSON.parse(fs.readFileSync(creditsPath, 'utf8')) as Record<string, unknown>;
  const msiDir = path.resolve(process.cwd(), 'assets/msi');

  assert.equal(theoryModules.length, 7);
  theoryModules.forEach((mod, index) => {
    assert.equal(mod.order, index + 1);
    assert.ok(mod.manualRef.includes('MSI PRO B660M-A DDR4'));
    assert.ok(credits[mod.primaryPhoto], `Missing photo credit for ${mod.primaryPhoto}`);
    if (mod.secondaryPhoto) {
      assert.ok(credits[mod.secondaryPhoto], `Missing photo credit for ${mod.secondaryPhoto}`);
    }
    assert.ok(mod.sections.length >= 2, `Expected >=2 sections for ${mod.id}`);
    for (const sec of mod.sections) {
      assert.ok(sec.bullets.length >= 2);
      if (sec.image?.key.startsWith('msi_')) {
        const fname = msiFileMap[sec.image.key];
        assert.ok(fname && fs.existsSync(path.join(msiDir, fname)), `Missing MSI PNG for ${sec.image.key}`);
      }
    }
    assert.ok(mod.video.id.length === 11);
    assert.equal(mod.quiz.length, 10, `Expected exactly 10 quiz questions for ${mod.id}`);
    for (const q of mod.quiz) {
      assert.equal(q.options.length, 4);
      assert.ok(q.correctIndex >= 0 && q.correctIndex <= 3);
      assert.ok(q.explanation.length > 20);
    }
    const perfect = Object.fromEntries(mod.quiz.map((q) => [q.id, q.correctIndex]));
    assert.deepEqual(gradeQuestions(mod.quiz, perfect), {
      correct: 10,
      total: 10,
      percentage: 100,
      passed: true,
    });
    const sixOfTen = Object.fromEntries(
      mod.quiz.map((q, idx) => [q.id, idx < 6 ? q.correctIndex : (q.correctIndex + 1) % 4]),
    );
    assert.deepEqual(gradeQuestions(mod.quiz, sixOfTen), {
      correct: 6,
      total: 10,
      percentage: 60,
      passed: false,
    });
    const sevenOfTen = Object.fromEntries(
      mod.quiz.map((q, idx) => [q.id, idx < 7 ? q.correctIndex : (q.correctIndex + 1) % 4]),
    );
    assert.deepEqual(gradeQuestions(mod.quiz, sevenOfTen), {
      correct: 7,
      total: 10,
      percentage: 70,
      passed: true,
    });
    assert.ok(mod.specsToCheck.length >= 3);
    assert.ok(mod.commonMistake.length > 15);
  });

  const allIds = [
    ...theoryModules.flatMap((mod) => mod.quiz.map((q) => q.id)),
    ...theoryQuiz.map((q) => q.id),
  ];
  assert.equal(allIds.length, 80);
  assert.equal(new Set(allIds).size, 80);
  assert.equal(theoryModuleById('cpu')?.order, 2);
  assert.equal(theoryModuleById('missing'), undefined);
});

test('assembly process diagram covers 4 phases across 8 ordered steps with visuals', () => {
  assert.equal(assemblyProcessSteps.length, 8);
  const phases = new Set(assemblyProcessSteps.map((step) => step.phase));
  assert.deepEqual([...phases], ['prepare', 'bench', 'chassis', 'wiring']);
  assemblyProcessSteps.forEach((step, index) => {
    assert.equal(step.stepNumber, index + 1);
    assert.ok(step.visuals.length >= 1);
    for (const visual of step.visuals) {
      assert.ok(visual.caption.length > 10);
    }
    assert.ok(step.checklist.length >= 2);
    assert.ok(step.caution.length > 10);
  });
});

test('theory quiz defines 10 valid questions and grades pass/fail at 70%', () => {
  assert.equal(theoryQuiz.length, 10);
  for (const q of theoryQuiz) {
    assert.equal(q.options.length, 4);
    assert.ok(q.correctIndex >= 0 && q.correctIndex <= 3);
    assert.ok(q.explanation.length > 15);
  }

  const perfectAnswers: Record<string, number> = {};
  const sixCorrectAnswers: Record<string, number> = {};
  const sevenCorrectAnswers: Record<string, number> = {};

  theoryQuiz.forEach((q, idx) => {
    perfectAnswers[q.id] = q.correctIndex;
    sixCorrectAnswers[q.id] = idx < 6 ? q.correctIndex : (q.correctIndex + 1) % 4;
    sevenCorrectAnswers[q.id] = idx < 7 ? q.correctIndex : (q.correctIndex + 1) % 4;
  });

  assert.deepEqual(gradeTheoryQuiz({}), { correct: 0, total: 10, percentage: 0, passed: false });
  assert.deepEqual(gradeTheoryQuiz(sixCorrectAnswers), { correct: 6, total: 10, percentage: 60, passed: false });
  assert.deepEqual(gradeTheoryQuiz(sevenCorrectAnswers), { correct: 7, total: 10, percentage: 70, passed: true });
  assert.deepEqual(gradeTheoryQuiz(perfectAnswers), { correct: 10, total: 10, percentage: 100, passed: true });
});

test('recordQuizScore tracks bestPercentage, pass state, and attempt count per quizId', () => {
  const first = recordQuizScore([], 'board', 8, 10, 1000);
  assert.equal(first.entry.percentage, 80);
  assert.equal(first.entry.passed, true);
  assert.equal(first.entry.bestPercentage, 80);
  assert.equal(first.entry.attempts, 1);

  const lower = recordQuizScore(first.nextScores, 'board', 5, 10, 2000);
  assert.equal(lower.entry.percentage, 50);
  assert.equal(lower.entry.passed, false);
  assert.equal(lower.entry.bestPercentage, 80);
  assert.equal(lower.entry.attempts, 2);
  assert.equal(lower.nextScores.length, 1);

  const higher = recordQuizScore(lower.nextScores, 'board', 9, 10, 3000);
  assert.equal(higher.entry.percentage, 90);
  assert.equal(higher.entry.passed, true);
  assert.equal(higher.entry.bestPercentage, 90);
  assert.equal(higher.entry.attempts, 3);
});
