import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  allCatalogParts,
  buildPresets,
  catalogCategories,
  catalogSpecs,
  extraParts,
  getCatalogPart,
  getPart,
  isCatalogCategory,
  parts,
} from '../src/domain/catalog.ts';
import {
  boardSuggestions,
  canAssemble,
  detailedExplanation,
  evaluate,
  evaluatePowerAdvisory,
  summarizeBuildAi,
} from '../src/domain/learning.ts';
import type { Conflict } from '../src/domain/learning.ts';

test('expanded catalog and presets cover LGA1700, AM4, and AM5 platforms cleanly', () => {
  assert.ok(parts.length >= 22);
  assert.equal(buildPresets.length, 5);
  for (const preset of buildPresets) {
    for (const id of Object.values(preset.selection)) {
      assert.ok(getPart(id), `Missing part ${id} in preset ${preset.id}`);
    }
    if (preset.tone === 'ok') {
      assert.equal(canAssemble(preset.selection), true);
    } else {
      assert.equal(canAssemble(preset.selection), false);
    }
  }
});

test('AM5 conflict provides detailed AI explanations, consequences, and board alternatives', () => {
  const selection = buildPresets.find((p) => p.id === 'faulty-socket-am5')!.selection;
  const conflict = evaluate(selection).find((c): c is Conflict => c.status === 'conflict' && c.ruleId === 'C01');
  assert.ok(conflict);

  const boards = boardSuggestions(selection, conflict);
  assert.ok(boards.some((b) => b.id === 'BOARD_MSI_B650M'));

  const explain = detailedExplanation(conflict, selection, 'explain');
  assert.match(explain, /AM5/);
  assert.match(explain, /LGA1700/);
  assert.match(explain, /MSI B650M Gaming Plus/);

  const consequence = detailedExplanation(conflict, selection, 'consequence');
  assert.match(consequence, /EZ Debug LED CPU/);

  const boardAlt = detailedExplanation(conflict, selection, 'board_alt');
  assert.match(boardAlt, /MSI B650M Gaming Plus/);
});

test('power advisory warns on high-TDP CPU paired with 450W PSU and summarizeBuildAi reports full status', () => {
  const tight = {
    cpu: 'CPU_I7_13700K',
    board: 'BOARD_MSI_B660M',
    memory: 'RAM_D4',
    storage: 'DRIVE_NVME_2TB',
    psu: 'PSU_450',
  };
  assert.equal(canAssemble(tight), true);
  const advisory = evaluatePowerAdvisory(tight);
  assert.equal(advisory?.status, 'warn');
  assert.match(advisory!.message, /650W/);

  const okSummary = summarizeBuildAi({ ...tight, psu: 'PSU_750' });
  assert.match(okSummary, /3\/3 quy tắc tương thích/);
});

test('catalog includes coolers, GPUs, case/fans, and cables with specs while preserving core build rules', () => {
  assert.equal(catalogCategories.length, 9);
  assert.equal(isCatalogCategory('cooler'), true);
  assert.equal(isCatalogCategory('gpu'), true);
  assert.equal(isCatalogCategory('case'), true);
  assert.equal(isCatalogCategory('cable'), true);
  assert.equal(allCatalogParts.length, parts.length + extraParts.length);

  for (const extra of extraParts) {
    assert.equal(getPart(extra.id), undefined);
    assert.equal(getCatalogPart(extra.id)?.id, extra.id);
    assert.ok(catalogSpecs(extra).length >= 2);
  }
  assert.equal(getCatalogPart('COOLER_AIO_240')?.category, 'cooler');
  assert.equal(getCatalogPart('GPU_RTX4060')?.category, 'gpu');
  assert.equal(getCatalogPart('FAN_SYS_120')?.category, 'case');
  assert.equal(getCatalogPart('CABLE_ATX_24')?.category, 'cable');
});
