import assert from 'node:assert/strict';
import test from 'node:test';
import {
  lesson3Annotations,
  lesson3AssemblySteps,
  lesson3PartById,
  lesson3PartByStt,
  tryDropLesson3,
} from '../src/domain/pcLesson3Model.ts';

test('lesson 3 annotations define all 17 ordered components with bilingual labels', () => {
  assert.equal(lesson3Annotations.length, 17);
  lesson3Annotations.forEach((item, index) => {
    assert.equal(item.stt, index + 1);
    assert.ok(item.english.trim().length > 2);
    assert.ok(item.vietnamese.trim().length > 2);
    assert.ok(item.summary.trim().length > 10);
    assert.ok(item.howTo.trim().length > 10);
    assert.ok(item.caution.trim().length > 10);
    assert.equal(lesson3PartById(item.id).stt, item.stt);
    assert.equal(lesson3PartByStt(item.stt).id, item.id);
  });

  assert.equal(lesson3PartByStt(1).english, 'Computer Case / Chassis');
  assert.equal(lesson3PartByStt(10).vietnamese, 'Cụm cổng kết nối sau');
  assert.equal(lesson3PartByStt(17).english, 'Output Device (Monitor)');

  // Every one of the 17 components maps to its own distinct accurate hardware image/diagram
  const photoKeys = new Set(lesson3Annotations.map((item) => item.photoKey));
  assert.equal(photoKeys.size, 17);
  assert.equal(lesson3PartByStt(3).photoKey, 'msi_dimm');
  assert.equal(lesson3PartByStt(4).photoKey, 'msi_pcie');
  assert.equal(lesson3PartByStt(5).photoKey, 'ide_port');
  assert.equal(lesson3PartByStt(6).photoKey, 'msi_sata');
  assert.equal(lesson3PartByStt(7).photoKey, 'cmos_battery');
  assert.equal(lesson3PartByStt(8).photoKey, 'southbridge');
  assert.equal(lesson3PartByStt(9).photoKey, 'northbridge');
  assert.equal(lesson3PartByStt(10).photoKey, 'rear_io');
  assert.equal(lesson3PartByStt(12).photoKey, 'ddr4');
  assert.equal(lesson3PartByStt(13).photoKey, 'hdd');
  assert.equal(lesson3PartByStt(14).photoKey, 'sata');
  assert.equal(lesson3PartByStt(16).photoKey, 'keyboard_mouse');
  assert.equal(lesson3PartByStt(17).photoKey, 'monitor');
});

test('lesson 3 assembly steps cover every annotation in 8 valid steps', () => {
  assert.equal(lesson3AssemblySteps.length, 8);
  const covered = new Set<number>();
  lesson3AssemblySteps.forEach((step, idx) => {
    assert.equal(step.order, idx + 1);
    assert.ok(step.partStts.includes(step.focusStt));
    for (const stt of step.partStts) covered.add(stt);
  });
  for (let stt = 1; stt <= 17; stt += 1) {
    assert.ok(covered.has(stt), `Missing annotation #${stt} from lesson 3 guided assembly steps`);
  }

  assert.equal(tryDropLesson3(0, 2, 0).ok, true);
  assert.equal(tryDropLesson3(0, 15, 0).ok, false);
  assert.equal(tryDropLesson3(1, 11, 2).ok, false);
  assert.equal(tryDropLesson3(1, 11, null).ok, false);
});
