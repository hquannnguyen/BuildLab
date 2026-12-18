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

test('nine valid placements including GPU and closing the case complete a build with no remaining steps', () => {
  let build = example();
  const targets: SlotId[] = ['tray', 'socket', 'dimm', 'cooler', 'nvme', 'power', 'cables', 'pcie', 'panel'];
  steps.forEach(({ id }, i) => {
    assert.equal(resumeStep(build.completed)?.id, id);
    const result = place(build, id, targets[i]);
    assert.ok(result.ok);
    build = result.build;
  });
  assert.equal(build.completed.length, steps.length);
  assert.equal(resumeStep(build.completed), undefined);
  assert.equal(assemblyLesson('S07', atlas).asset, 'cables');
  assert.equal(assemblyLesson('S08', atlas).asset, 'gpu');
  assert.equal(assemblyLesson('S09', atlas).asset, 'panel');
});

test('GPU and side-panel steps unlock in order and reject wrong slots in both languages', () => {
  const build = example();
  assert.equal(place(build, 'S08', 'pcie').ok, false);
  assert.equal(place(build, 'S09', 'panel').ok, false);
  const ready: Build = { ...build, completed: ['S01', 'S02', 'S03', 'S04', 'S05', 'S06', 'S07'] };
  for (const locale of ['vi', 'en'] as const) {
    const wrong = place(ready, 'S08', 'dimm', locale);
    assert.equal(wrong.ok, false);
    assert.match(wrong.message, locale === 'en' ? /longest reinforced slot/ : /khe dài nhất/);
    assert.equal(place(ready, 'S09', 'panel', locale).ok, false, 'panel needs the GPU first');
  }
  const withGpu = place(ready, 'S08', 'pcie');
  assert.ok(withGpu.ok);
  assert.equal(place(withGpu.build, 'S09', 'tray').ok, false);
  assert.ok(place(withGpu.build, 'S09', 'panel', 'en').ok);
  assert.deepEqual(availableTargets(assemblyLesson('S08', atlas)).includes('pcie'), true);
  assert.deepEqual(availableTargets(assemblyLesson('S09', atlas)).includes('panel'), true);
});

test('GPU step uses the chosen card, falls back to a sample card and the panel step uses the chosen case', () => {
  const sample = inspectDeskPart('gpu', atlas);
  assert.equal(sample.part?.category, 'gpu');
  assert.equal(sample.stepId, 'S08');
  const chosen = inspectDeskPart('gpu', { ...atlas, gpu: 'GPU_RTX4070S' });
  assert.match(chosen.name, /Tri-Fan/);
  assert.equal(assemblyLesson('S08', { ...atlas, gpu: 'GPU_RTX4070S' }).name, chosen.name);
  assert.equal(inspectDeskPart('panel', { ...atlas, case: 'CASE_ITX_MINI' }).part?.category, 'case');
  const dropped = tryDropAsset({ ...example(), completed: ['S01', 'S02', 'S03', 'S04', 'S05', 'S06', 'S07'] }, 'S08', 'gpu', 'pcie');
  assert.ok(dropped.ok);
  const wrongPart = tryDropAsset({ ...example(), completed: ['S01', 'S02', 'S03', 'S04', 'S05', 'S06', 'S07'] }, 'S08', 'panel', 'panel');
  assert.equal(wrongPart.ok, false);
});

test('GPU and panel lessons are fully translated into English', () => {
  for (const id of ['S08', 'S09'] as const) {
    const lesson = assemblyLesson(id, atlas, 'en');
    for (const text of [lesson.name, lesson.caption, lesson.hint]) assert.doesNotMatch(text, /[À-ỹ]/, text);
  }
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

test('AMD sockets use the AMD guide and a cooler that supports the CPU socket', () => {
  const am5 = { cpu: 'CPU_R5_7600', board: 'BOARD_MSI_B650M', memory: 'RAM_D5_32', storage: 'DRIVE_NVME', psu: 'PSU_750' } as const;
  assert.equal(assemblyLesson('S02', am5).manual, 'amd');
  assert.equal(assemblyLesson('S02', atlas).manual, 'intel');
  assert.equal(inspectDeskPart('cooler', am5).part?.id, 'COOLER_DUAL_TOWER');
  assert.equal(inspectDeskPart('cooler', atlas).part?.id, 'COOLER_AIR_STOCK');
});

test('English locale returns translated lessons, slots and feedback for every step', () => {
  const vietnamese = /[ạảãàáâậầấẩẫăắằẵặẳẹẻẽèéêếềểễệỉĩịọỏõòóôộồốổỗơớờởỡợụủũùúưứừửữựỳỵỷỹđ]/i;
  for (const item of steps) {
    const lesson = assemblyLesson(item.id, atlas, 'en');
    assert.doesNotMatch(`${lesson.caption} ${lesson.hint}`, vietnamese);
    assert.notEqual(lesson.caption, assemblyLesson(item.id, atlas).caption);
  }
  const wrong = place(example(), 'S01', 'socket', 'en');
  assert.equal(wrong.ok, false);
  if (!wrong.ok) assert.doesNotMatch(wrong.message, vietnamese);
  const drag = tryDropAsset(example(), 'S01', 'cpu', 'tray', 'en');
  assert.equal(drag.ok, false);
  if (!drag.ok) assert.doesNotMatch(drag.message, vietnamese);
  assert.equal(inspectDeskPart('psu', atlas, 'en').stepTitle, 'Mount PSU into chassis');
});
