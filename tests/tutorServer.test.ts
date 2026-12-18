import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';
import { catalogVersion } from '../src/domain/catalog.ts';
import { server } from '../server/tutor.ts';

let base = '';
before(async () => {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
after(() => new Promise<void>((resolve) => { server.close(() => resolve()); server.closeAllConnections(); }));

const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  fetch(`${base}${path}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body),
  });

const faulty = { cpu: 'CPU_I5_13400', board: 'BOARD_MSI_B660M', memory: 'RAM_D5_32', storage: 'DRIVE_NVME', psu: 'PSU_650' };

test('health reports whether an AI backend is configured and unknown routes 404', async () => {
  const health = await fetch(`${base}/health`);
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { ok: true, aiConfigured: false });
  assert.equal((await fetch(`${base}/nope`)).status, 404);
  assert.equal((await fetch(`${base}/v1/tutor/review`)).status, 405);
});

test('explanations fall back to local text in both locales and name the right rule', async () => {
  for (const locale of ['vi', 'en'] as const) {
    const response = await post('/v1/tutor/explanations', { catalogVersion, locale, mode: 'explain', ruleId: 'C02', selection: faulty });
    assert.equal(response.status, 200);
    const body = await response.json() as { ruleId: string; explanation: string; source: string; suggestedPartIds: string[] };
    assert.equal(body.ruleId, 'C02');
    assert.equal(body.source, 'local');
    assert.ok(body.explanation.length > 20);
    assert.ok(body.suggestedPartIds.includes('RAM_D4'));
    if (locale === 'en') assert.match(body.explanation, /Technical cause/);
  }
});

test('new rules C04-C06 are accepted, and a rule without a current conflict is a 409', async () => {
  const weak = { ...faulty, memory: 'RAM_D4', storage: 'DRIVE_NVME_2TB', cpu: 'CPU_I7_13700K', gpu: 'GPU_RTX4070S', psu: 'PSU_450' };
  const power = await post('/v1/tutor/explanations', { catalogVersion, mode: 'consequence', ruleId: 'C04', selection: weak });
  assert.equal(power.status, 200);
  assert.deepEqual((await power.json() as { suggestedPartIds: string[] }).suggestedPartIds.sort(), ['PSU_650', 'PSU_750']);
  const none = await post('/v1/tutor/explanations', { catalogVersion, mode: 'explain', ruleId: 'C05', selection: weak });
  assert.equal(none.status, 409);
});

test('review summarises the build with the requested locale', async () => {
  const vi = await post('/v1/tutor/review', { catalogVersion, selection: faulty });
  assert.match((await vi.json() as { explanation: string }).explanation, /lỗi tương thích/);
  const en = await post('/v1/tutor/review', { catalogVersion, locale: 'en', selection: faulty });
  assert.match((await en.json() as { explanation: string }).explanation, /compatibility issue/);
});

test('chat answers offline, honours locale and rejects invalid messages', async () => {
  const reply = await post('/v1/tutor/chat', { catalogVersion, locale: 'en', message: 'What are the compatibility rules?' });
  assert.equal(reply.status, 200);
  const body = await reply.json() as { text: string; source: string };
  assert.equal(body.source, 'local');
  assert.match(body.text, /C01/);
  assert.equal((await post('/v1/tutor/chat', { catalogVersion, message: '   ' })).status, 400);
  assert.equal((await post('/v1/tutor/chat', { catalogVersion, message: 'x'.repeat(501) })).status, 400);
});

test('payload validation: catalog version, locale, selection, mode and size are enforced', async () => {
  assert.equal((await post('/v1/tutor/review', { catalogVersion: 'old', selection: faulty })).status, 400);
  assert.equal((await post('/v1/tutor/review', { catalogVersion, locale: 'fr', selection: faulty })).status, 400);
  assert.equal((await post('/v1/tutor/review', { catalogVersion, selection: { cpu: 'RAM_D4' } })).status, 400);
  assert.equal((await post('/v1/tutor/explanations', { catalogVersion, mode: 'bogus', ruleId: 'C01', selection: faulty })).status, 400);
  const tooBig = await post('/v1/tutor/review', { catalogVersion, selection: faulty, pad: 'x'.repeat(5000) });
  assert.equal(tooBig.status, 400);
  const bad = await fetch(`${base}/v1/tutor/review`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{nope' });
  assert.equal(bad.status, 400);
});

test('CORS allows localhost origins and rejects unknown ones', async () => {
  const local = await fetch(`${base}/health`, { headers: { Origin: 'http://localhost:8081' } });
  assert.equal(local.headers.get('access-control-allow-origin'), 'http://localhost:8081');
  const evil = await fetch(`${base}/health`, { headers: { Origin: 'https://evil.example' } });
  assert.equal(evil.status, 403);
});
