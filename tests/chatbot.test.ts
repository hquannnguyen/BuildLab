import assert from 'node:assert/strict';
import test from 'node:test';
import { answerChatOffline, defaultQuickPrompts } from '../src/domain/chatbot.ts';
import { atlas, faultyMemory } from '../src/domain/catalog.ts';
import type { Build } from '../src/domain/learning.ts';

test('chatbot explains comparisons, Lesson 3 pins, and Lesson 4 custom loop accurately offline', () => {
  assert.ok(defaultQuickPrompts.length >= 4);

  const chipReply = answerChatOffline('Northbridge và Southbridge khác nhau thế nào?');
  assert.equal(chipReply.source, 'local');
  assert.match(chipReply.text, /Northbridge/);
  assert.match(chipReply.text, /Southbridge/);
  assert.equal(chipReply.actions[0]?.pathname, '/pc3d');
  assert.equal(chipReply.actions[0]?.params?.profile, 'lesson3');

  const cmosReply = answerChatOffline('Pin CMOS CR2032 hết thì bị gì?');
  assert.match(cmosReply.text, /CR2032/);
  assert.match(cmosReply.text, /BIOS/);

  const ideReply = answerChatOffline('Cổng IDE 40 chân để làm gì?');
  assert.match(ideReply.text, /PATA/);

  const loopReply = answerChatOffline('Tản nước Custom Bài 4 gồm những cụm nào?');
  assert.match(loopReply.text, /dream-computer-setup\.glb|Waterblock/i);
  assert.equal(loopReply.actions[0]?.params?.profile, 'lesson4');
});

test('chatbot diagnoses active build compatibility, power advisory, and guided prerequisites', () => {
  const brokenBuild: Build = {
    id: 'b-err',
    name: 'PC Loi RAM',
    selection: faultyMemory,
    completed: [],
    updatedAt: 1000,
  };
  const brokenReply = answerChatOffline('Cấu hình hiện tại của tôi ổn chưa?', { activeBuild: brokenBuild });
  assert.match(brokenReply.text, /C02|lỗi tương thích/i);
  assert.equal(brokenReply.actions[0]?.pathname, '/build/[id]');

  const readyBuild: Build = {
    id: 'b-ok',
    name: 'PC Chuan',
    selection: atlas,
    completed: ['S01'],
    updatedAt: 2000,
  };
  const okReply = answerChatOffline('Kiểm tra cấu hình của tôi', { activeBuild: readyBuild });
  assert.match(okReply.text, /3\/3 quy tắc/);
  assert.match(okReply.text, /1\/7 bước/);
  assert.equal(okReply.actions[0]?.pathname, '/assembly/[id]');

  const stepReply = answerChatOffline('Tại sao bước S04 bị khóa?');
  assert.match(stepReply.text, /S02/);

  const partReply = answerChatOffline('Thông số Core i7-13700K');
  assert.match(partReply.text, /LGA1700/);
  assert.equal(partReply.actions[0]?.pathname, '/part/[id]');
});
