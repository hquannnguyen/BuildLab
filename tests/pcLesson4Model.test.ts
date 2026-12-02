import assert from 'node:assert/strict';
import test from 'node:test';
import { lesson4PartById, lesson4PartByStt, lesson4Parts, tryDropLesson4 } from '../src/domain/pcLesson4Model.ts';

test('lesson 4 parts define 12 ordered custom water-cooling components cleanly', () => {
  assert.equal(lesson4Parts.length, 12);
  const ids = new Set<string>();
  lesson4Parts.forEach((part, index) => {
    assert.equal(part.stt, index + 1);
    assert.ok(!ids.has(part.id), `Duplicate id ${part.id}`);
    ids.add(part.id);
    assert.ok(part.nodeNames.length > 0);
    assert.equal(part.explodeOffset.length, 3);
    assert.ok(part.english.trim().length > 2);
    assert.ok(part.vietnamese.trim().length > 2);
    assert.equal(lesson4PartById(part.id).stt, part.stt);
    assert.equal(lesson4PartByStt(part.stt).id, part.id);
  });

  assert.equal(lesson4PartByStt(8).id, 'gpu');
  assert.equal(lesson4PartByStt(11).id, 'watercooling');
  assert.equal(lesson4PartByStt(12).id, 'glass');

  const photoKeys = new Set(lesson4Parts.map((part) => part.photoKey));
  assert.equal(photoKeys.size, 12);
  assert.equal(lesson4PartByStt(5).photoKey, 'm2_nvme_pro');
  assert.equal(lesson4PartByStt(6).photoKey, 'ddr5');
  assert.equal(lesson4PartByStt(7).photoKey, 'sata');
  assert.equal(lesson4PartByStt(9).photoKey, 'aio');
  assert.equal(lesson4PartByStt(11).photoKey, 'custom_loop');
  assert.equal(lesson4PartByStt(12).photoKey, 'case_glass');

  assert.equal(tryDropLesson4(1, 2, 2).ok, true);
  assert.equal(tryDropLesson4(1, 8, 2).ok, false);
  assert.equal(tryDropLesson4(2, 3, 5).ok, false);
  assert.equal(tryDropLesson4(2, 3, null).ok, false);
});
