import assert from 'node:assert/strict';
import { test } from 'node:test';
import { allCatalogParts, atlas, cleanSelection, getCatalogPart, optionalChoices, selectionKey } from '../src/domain/catalog.ts';
import type { Selection } from '../src/domain/catalog.ts';
import {
  boardSuggestions, canAssemble, detailedExplanation, evaluate, grade, requiredPsuWatts, scenarios, suggestions,
} from '../src/domain/learning.ts';
import type { Conflict } from '../src/domain/learning.ts';

const intel: Selection = { cpu: 'CPU_I5_13400', board: 'BOARD_MSI_B660M', memory: 'RAM_D4', storage: 'DRIVE_NVME_2TB', psu: 'PSU_650' };
const conflictOf = (selection: Selection, ruleId: string) =>
  evaluate(selection).find((entry): entry is Conflict => entry.ruleId === ruleId && entry.status === 'conflict');

test('a plain 5-part build runs four rules and optional rules appear only when parts are chosen', () => {
  assert.deepEqual(evaluate(intel).map((entry) => entry.ruleId), ['C01', 'C02', 'C03', 'C04']);
  assert.ok(canAssemble(intel));
  const full = { ...intel, cooler: 'COOLER_DUAL_TOWER', gpu: 'GPU_RTX4060', case: 'CASE_AIRFLOW' };
  assert.deepEqual(evaluate(full).map((entry) => entry.ruleId), ['C01', 'C02', 'C03', 'C04', 'C05', 'C06']);
  assert.ok(canAssemble(full));
});

test('C04 requires CPU + GPU + 150 W plus 30% headroom from the PSU', () => {
  assert.equal(requiredPsuWatts(intel), 300);
  assert.equal(requiredPsuWatts({ ...intel, cpu: 'CPU_I7_13700K', gpu: 'GPU_RTX4070S' }), 650);
  assert.equal(requiredPsuWatts({}), null);
  const weak = { ...intel, cpu: 'CPU_I7_13700K', gpu: 'GPU_RTX4070S', psu: 'PSU_450' };
  const conflict = conflictOf(weak, 'C04');
  assert.ok(conflict);
  assert.equal(conflict.part.id, 'PSU_450');
  assert.deepEqual(suggestions(weak, conflict).map((part) => part.id).sort(), ['PSU_650', 'PSU_750']);
  assert.deepEqual(boardSuggestions(weak, conflict), []);
  assert.ok(canAssemble({ ...weak, psu: 'PSU_650' }));
});

test('C05 rejects a cooler that misses the CPU socket or is rated below the CPU TDP', () => {
  const wrongSocket = { ...atlas, cpu: 'CPU_R5_5600', board: 'BOARD_ASUS_B550M', cooler: 'COOLER_AIR_STOCK' };
  const socket = conflictOf(wrongSocket, 'C05');
  assert.ok(socket);
  assert.equal(socket.observed, 'AM4');
  assert.deepEqual(suggestions(wrongSocket, socket).map((part) => part.id).sort(), ['COOLER_AIO_240', 'COOLER_DUAL_TOWER']);
  const hot = { ...intel, cpu: 'CPU_I7_13700K', cooler: 'COOLER_AIR_STOCK' };
  const tdp = conflictOf(hot, 'C05');
  assert.ok(tdp);
  assert.deepEqual(tdp.accepted, ['≤ 95W']);
  assert.equal(evaluate({ ...intel, cooler: 'COOLER_AIR_STOCK' }).find((entry) => entry.ruleId === 'C05')?.status, 'pass');
});

test('C06 matches board form factor against case support and ignores fans', () => {
  const tooSmall = { ...intel, case: 'CASE_ITX_MINI' };
  const conflict = conflictOf(tooSmall, 'C06');
  assert.ok(conflict);
  assert.equal(conflict.observed, 'microATX');
  assert.deepEqual(suggestions(tooSmall, conflict).map((part) => part.id), ['CASE_AIRFLOW']);
  assert.ok(boardSuggestions(tooSmall, conflict).every((board) => board.formFactor === 'Mini-ITX'));
  assert.deepEqual(optionalChoices('case').map((part) => part.id), ['CASE_AIRFLOW', 'CASE_ITX_MINI']);
  assert.ok(allCatalogParts.some((part) => part.id === 'FAN_SYS_120'));
});

test('every new rule explains itself in both languages in all tutor modes', () => {
  const vietnamese = /[ạảãàáâậầấẩẫăắằẵặẳẹẻẽèéêếềểễệỉĩịọỏõòóôộồốổỗơớờởỡợụủũùúưứừửữựỳỵỷỹđ]/i;
  const cases = [
    { ...intel, cpu: 'CPU_I7_13700K', gpu: 'GPU_RTX4070S', psu: 'PSU_450' },
    { ...atlas, cpu: 'CPU_R5_5600', board: 'BOARD_ASUS_B550M', cooler: 'COOLER_AIR_STOCK' },
    { ...intel, case: 'CASE_ITX_MINI' },
  ];
  for (const selection of cases) {
    const conflict = evaluate(selection).find((entry): entry is Conflict => entry.status === 'conflict');
    assert.ok(conflict, JSON.stringify(selection));
    // Catalog part names are not localized yet, so strip them before checking the explanation text itself.
    const names = allCatalogParts.map((part) => part.name).sort((a, b) => b.length - a.length);
    const stripNames = (text: string) => names.reduce((value, name) => value.split(name).join(''), text);
    for (const mode of ['explain', 'hint', 'consequence', 'board_alt'] as const) {
      assert.ok(detailedExplanation(conflict, selection, mode).length > 20);
      assert.doesNotMatch(stripNames(detailedExplanation(conflict, selection, mode, 'en')), vietnamese);
    }
  }
});

test('advanced practice scenarios each contain exactly their target conflict and grade correctly', () => {
  assert.equal(scenarios.length, 6);
  for (const scenario of scenarios) {
    const conflicts = evaluate(scenario.selection).filter((entry) => entry.status === 'conflict');
    assert.deepEqual(conflicts.map((entry) => entry.ruleId), [scenario.ruleId], scenario.id);
    assert.ok(scenario.choices.every((id) => getCatalogPart(id)), scenario.id);
    const winners = scenario.choices.filter((id) => grade(scenario, id));
    assert.ok(winners.length >= 1, scenario.id);
  }
  const byId = Object.fromEntries(scenarios.map((scenario) => [scenario.id, scenario]));
  assert.deepEqual(byId.power.choices.filter((id) => grade(byId.power, id)), ['PSU_750']);
  assert.deepEqual(byId.cooler.choices.filter((id) => grade(byId.cooler, id)), ['COOLER_DUAL_TOWER']);
  assert.deepEqual(byId.case.choices.filter((id) => grade(byId.case, id)), ['CASE_ITX_MINI']);
});

test('cleanSelection and selectionKey accept optional parts only in their own category', () => {
  assert.deepEqual(cleanSelection({ ...intel, gpu: 'GPU_RTX4060' }), { ...intel, gpu: 'GPU_RTX4060' });
  assert.equal(cleanSelection({ ...intel, gpu: 'COOLER_AIO_240' }), null);
  assert.equal(cleanSelection({ ...intel, cable: 'CABLE_ATX_24' }), null);
  assert.notEqual(selectionKey(intel), selectionKey({ ...intel, case: 'CASE_AIRFLOW' }));
});
