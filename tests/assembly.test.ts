import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assemblyLesson, availableTargets, inspectDeskPart, place, tryDropAsset } from '../src/domain/assembly.ts';
import type { SlotId } from '../src/domain/assembly.ts';
import { atlas, faultyMemory } from '../src/domain/catalog.ts';
import { resumeStep, steps } from '../src/domain/learning.ts';
import type { Build } from '../src/domain/learning.ts';

const example = (selection = atlas): Build => ({
  id: 'lab-test', name: 'PC học tập', selection, completed: [], updatedAt: 0,
});

test('3D placement rejects incompatible builds and steps missing prerequisites', () => {
  const inconsistent = example(faultyMemory);
  const result = place(inconsistent, 'S01', 'tray');
  assert.equal(result.ok, false);
  assert.equal(place(example(), 'S02', 'socket').ok, false);
  assert.deepEqual(inconsistent.completed, []);
});

test('wrong location returns a hint and leaves progress untouched', () => {
  const build = example();
  const wrong = place(build, 'S01', 'power');
  assert.ok(!wrong.ok && wrong.reason === 'wrong');
  assert.match(wrong.message, /bộ nguồn.*chân đỡ/i);
  assert.deepEqual(build.completed, []);
});

test('storage lesson targets the selected drive format', () => {
  const sata = example({ ...atlas, storage: 'DRIVE_SATA' });
  const seatedBoard = place(sata, 'S01', 'tray');
  assert.ok(seatedBoard.ok);
  assert.ok(availableTargets(assemblyLesson('S05', sata.selection)).includes('sata'));
  assert.ok(availableTargets(assemblyLesson('S05', sata.selection)).includes('nvme'));
  assert.equal(place(seatedBoard.build, 'S05', 'nvme').ok, false);
  assert.ok(place(seatedBoard.build, 'S05', 'sata').ok);
  assert.equal(assemblyLesson('S05', atlas).target, 'nvme');
});

test('seven valid placements including wiring complete a build with no remaining steps', () => {
  let build = example();
  const targets: SlotId[] = ['tray', 'socket', 'dimm', 'cooler', 'nvme', 'power', 'cables'];
  steps.forEach(({ id }, i) => {
    assert.equal(resumeStep(build.completed)?.id, id);
    const result = place(build, id, targets[i]);
    assert.ok(result.ok);
    build = result.build;
  });
  assert.equal(build.completed.length, steps.length);
  assert.equal(resumeStep(build.completed), undefined);
  assert.equal(assemblyLesson('S07', atlas).asset, 'cables');
});

test('inspectDeskPart and tryDropAsset report component info and reject wrong-part or wrong-slot drops', () => {
  const build = example();
  const cpuInfo = inspectDeskPart('cpu', build.selection);
  assert.equal(cpuInfo.stepId, 'S02');
  assert.ok(cpuInfo.specs.some((s) => s.label === 'Socket'));

  const wrongPart = tryDropAsset(build, 'S01', 'psu', 'power');
  assert.equal(wrongPart.ok, false);
  assert.equal(wrongPart.reason, 'wrong_part');
  assert.match(wrongPart.message, /Bước hiện tại/);

  const missed = tryDropAsset(build, 'S01', 'board', null);
  assert.equal(missed.ok, false);
  assert.equal(missed.reason, 'missed');

  const wrongSlot = tryDropAsset(build, 'S01', 'board', 'power');
  assert.equal(wrongSlot.ok, false);
  assert.equal(wrongSlot.reason, 'wrong');

  const rightDrop = tryDropAsset(build, 'S01', 'board', 'tray');
  assert.equal(rightDrop.ok, true);
  assert.deepEqual(rightDrop.build.completed, ['S01']);
});
