import assert from 'node:assert/strict';
import { test } from 'node:test';
import { atlas, cleanSelection, faultyMemory } from '../src/domain/catalog.ts';
import { accuracy, canAssemble, complete, evaluate, grade, resumeStep, scenarios, suggestions, updateBuild } from '../src/domain/learning.ts';
import type { Build } from '../src/domain/learning.ts';

function demo(): Build {
  return { id: 'demo', name: 'PC học tập', selection: atlas, completed: [], updatedAt: 0 };
}

test('valid, pending and conflicting part pairs include the relevant evidence', () => {
  assert.equal(canAssemble(atlas), true);
  assert.equal(canAssemble({ ...atlas, psu: undefined }), false);
  assert.equal(evaluate({ cpu: atlas.cpu })[0]?.status, 'pending');
  const result = evaluate(faultyMemory).find((check) => check.ruleId === 'C02');
  assert.ok(result?.status === 'conflict');
  assert.equal(result.part.id, 'RAM_D5');
  assert.equal(result.board.id, 'BOARD_ATLAS4');
  assert.deepEqual(suggestions(faultyMemory, result).map((part) => part.id), ['RAM_D4']);
  assert.equal(evaluate({ ...atlas, cpu: 'CPU_CEDAR' })[0]?.status, 'conflict');
  assert.equal(evaluate({ ...atlas, board: 'BOARD_CEDAR' })[2]?.status, 'conflict');
  assert.equal(cleanSelection({ memory: 'CPU_A' }), null);
});

test('prerequisites unlock only after completion and resumes the first available step', () => {
  const build = demo();
  assert.equal(complete(build, 'S04'), build);
  const boardDone = complete(build, 'S01');
  assert.equal(resumeStep(boardDone.completed)?.id, 'S02');
  assert.equal(complete(boardDone, 'S04'), boardDone);
  const cpuDone = complete(boardDone, 'S02');
  assert.equal(complete(cpuDone, 'S04').completed.includes('S04'), true);
  assert.equal(complete(cpuDone, 'S02'), cpuDone);
  const noCompatibility = { ...cpuDone, selection: faultyMemory };
  assert.equal(complete(noCompatibility, 'S04'), noCompatibility);
  assert.deepEqual(updateBuild(cpuDone, 'New title', atlas).completed, ['S01', 'S02']);
  assert.deepEqual(updateBuild(cpuDone, 'New parts', faultyMemory).completed, []);
});

test('both practice question modes grade against the shared compatibility rules', () => {
  const [memory, cpu, storage] = scenarios;
  assert.equal(grade(memory, 'RAM_D5'), false);
  assert.equal(grade(memory, 'RAM_D4'), true);
  assert.equal(grade(cpu, 'CPU_CEDAR'), true);
  assert.equal(grade(cpu, 'CPU_A'), false);
  assert.equal(grade(storage, 'DRIVE_SATA'), true);
  assert.equal(grade(storage, 'DRIVE_NVME'), false);
});

test('first-attempt accuracy handles an empty history and the worked 1-of-2 example', () => {
  assert.deepEqual(accuracy([]), { correct: 0, total: 0, percentage: null });
  assert.deepEqual(accuracy([
    { scenarioId: 'memory', partId: 'RAM_D5', correct: false, createdAt: 1 },
    { scenarioId: 'storage', partId: 'DRIVE_SATA', correct: true, createdAt: 2 },
  ]), { correct: 1, total: 2, percentage: 50 });
});

test('English locale explains conflicts, power and build reviews without Vietnamese text', async () => {
  const { evaluate, detailedExplanation, localExplanation, summarizeBuildAi, evaluatePowerAdvisory, conflictMessage, stepText, steps } = await import('../src/domain/learning.ts');
  const { faultyMemory, atlas } = await import('../src/domain/catalog.ts');
  const vietnamese = /[ạảãàáâậầấẩẫăắằẵặẳẹẻẽèéêếềểễệỉĩịọỏõòóôộồốổỗơớờởỡợụủũùúưứừửữựỳỵỷỹđ]/i;
  const conflict = evaluate(faultyMemory).find((entry) => entry.status === 'conflict');
  assert.ok(conflict && conflict.status === 'conflict');
  for (const mode of ['explain', 'hint', 'consequence', 'board_alt'] as const) {
    assert.doesNotMatch(detailedExplanation(conflict, faultyMemory, mode, 'en'), vietnamese);
  }
  assert.doesNotMatch(localExplanation(conflict, faultyMemory, 'explain', 'en'), vietnamese);
  assert.doesNotMatch(localExplanation(conflict, faultyMemory, 'hint', 'en'), vietnamese);
  assert.doesNotMatch(conflictMessage(conflict, 'en'), vietnamese);
  assert.doesNotMatch(summarizeBuildAi(faultyMemory, 'en'), vietnamese);
  assert.doesNotMatch(summarizeBuildAi(atlas, 'en'), vietnamese);
  assert.doesNotMatch(summarizeBuildAi({}, 'en'), vietnamese);
  assert.doesNotMatch(evaluatePowerAdvisory(atlas, 'en')?.message ?? '', vietnamese);
  for (const item of steps) assert.doesNotMatch(`${stepText(item.id, 'en').action} ${stepText(item.id, 'en').note}`, vietnamese);
  assert.equal(conflictMessage(conflict), conflict.message);
});
