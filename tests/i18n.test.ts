import assert from 'node:assert/strict';
import test from 'node:test';
import { atlas, catalogCategories, faultyMemory } from '../src/domain/catalog.ts';
import { answerChatOffline, quickPromptsForLocale } from '../src/domain/chatbot.ts';
import {
  categoryLabel,
  categoryShort,
  en,
  presetLabel,
  ruleLabel,
  scenarioDifficulty,
  scenarioPrompt,
  scenarioTitle,
  stepTitle,
  t,
  vi,
} from '../src/domain/i18n.ts';
import { initialProgress, scenarios, steps } from '../src/domain/learning.ts';
import type { Build } from '../src/domain/learning.ts';

test('vi and en dictionaries have identical keys and non-empty values', () => {
  const viKeys = Object.keys(vi).sort();
  const enKeys = Object.keys(en).sort();
  assert.deepEqual(enKeys, viKeys);

  for (const key of viKeys) {
    const k = key as keyof typeof vi;
    assert.ok(vi[k].trim().length > 0, `vi.${key} must not be empty`);
    assert.ok(en[k].trim().length > 0, `en.${key} must not be empty`);
  }

  assert.equal(initialProgress.locale, 'vi');
});

test('t() interpolates parameters and translates domain helpers', () => {
  assert.equal(t('vi', 'home.heroTitle'), 'Tự lắp chiếc PC đầu tiên');
  assert.equal(t('en', 'home.heroTitle'), 'Build your first PC');
  assert.equal(t('en', 'home.statTheoryValue', { count: 7 }), '7 lessons');
  assert.equal(t('vi', 'home.statTheoryValue', { count: 7 }), '7 bài');

  for (const cat of catalogCategories) {
    assert.ok(categoryLabel('vi', cat).length > 0);
    assert.ok(categoryLabel('en', cat).length > 0);
    assert.ok(categoryShort('vi', cat).length > 0);
    assert.ok(categoryShort('en', cat).length > 0);
  }

  assert.equal(ruleLabel('en', 'C01'), 'CPU Socket');
  assert.equal(ruleLabel('en', 'C02'), 'RAM Generation');
  assert.equal(ruleLabel('en', 'C03'), 'Storage Interface');

  for (const step of steps) {
    assert.ok(stepTitle('en', step.id).length > 0);
    assert.equal(stepTitle('vi', step.id), step.title);
  }

  for (const scenario of scenarios) {
    assert.ok(scenarioTitle('en', scenario.id).length > 0);
    assert.ok(scenarioPrompt('en', scenario.id).length > 0);
    assert.ok(scenarioDifficulty('en', scenario.difficulty).length > 0);
  }

  assert.equal(presetLabel('en', 'amd-am5-ddr5'), 'AMD AM5 DDR5');
});

test('offline chatbot supports English when locale is en and preserves Vietnamese default', () => {
  const viQuick = quickPromptsForLocale('vi');
  const enQuick = quickPromptsForLocale('en');
  assert.ok(viQuick.length >= 4);
  assert.ok(enQuick.length >= 4);

  const welcomeEn = answerChatOffline('hello', { locale: 'en' });
  assert.equal(welcomeEn.source, 'local');
  assert.match(welcomeEn.text, /BuildLab Assistant/);
  assert.match(welcomeEn.topic, /Hello/i);

  const brokenBuild: Build = {
    id: 'b-en',
    name: 'Test Faulty RAM',
    selection: faultyMemory,
    completed: [],
    updatedAt: 1000,
  };
  const checkEn = answerChatOffline('Is my current PC build compatible?', {
    activeBuild: brokenBuild,
    locale: 'en',
  });
  assert.match(checkEn.text, /C02/);
  assert.match(checkEn.text, /RAM Generation/);

  const validBuild: Build = {
    id: 'b-ok',
    name: 'Valid Build',
    selection: atlas,
    completed: ['S01'],
    updatedAt: 2000,
  };
  const validEn = answerChatOffline('Is my current PC build compatible?', {
    activeBuild: validBuild,
    locale: 'en',
  });
  assert.match(validEn.text, /0 conflicts/);

  const emptyEn = answerChatOffline('   ', { locale: 'en' });
  assert.match(emptyEn.text, /Ask a question/);
});
