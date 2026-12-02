import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { desktopPcParts, partById, partTransform, proDesktopPcParts, proPartById } from '../src/domain/desktopPcModel.ts';

test('desktop PC BOM defines 16 ordered parts with complete assembly instructions', () => {
  assert.equal(desktopPcParts.length, 16);
  const ids = new Set(desktopPcParts.map((part) => part.id));
  assert.equal(ids.size, 16);
  desktopPcParts.forEach((part, index) => {
    assert.equal(part.order, index + 1);
    assert.ok(part.code.length > 0);
    assert.ok(part.howTo.length > 10);
    assert.ok(part.caution.length > 10);
    assert.ok(part.fasteners.length > 3);
  });
});

test('desktop-pc-meshes.json matches every BOM part with valid triangle indices', () => {
  const meshPath = path.resolve(process.cwd(), 'assets/desktop-pc-meshes.json');
  const meshes = JSON.parse(fs.readFileSync(meshPath, 'utf8')) as Record<
    string,
    { vertices: [number, number, number][]; triangles: [number, number, number, number][]; colors: string[] }
  >;
  for (const part of desktopPcParts) {
    const mesh = meshes[part.id];
    assert.ok(mesh, `Missing mesh for ${part.id}`);
    assert.ok(mesh.vertices.length >= 8, `Expected vertices for ${part.id}`);
    assert.ok(mesh.triangles.length >= 12, `Expected triangles for ${part.id}`);
    for (const [a, b, c, mat] of mesh.triangles) {
      assert.ok(a >= 0 && a < mesh.vertices.length);
      assert.ok(b >= 0 && b < mesh.vertices.length);
      assert.ok(c >= 0 && c < mesh.vertices.length);
      assert.ok(mat >= 0 && mat < mesh.colors.length);
    }
  }
});

test('partTransform interpolates explode offsets and active step insertion', () => {
  const cpu = partById('cpu');
  assert.deepEqual(partTransform(cpu, 0), [0, 0, 0]);
  assert.deepEqual(partTransform(cpu, 1), cpu.explodeOffset);
  assert.deepEqual(partTransform(cpu, 0, 'cpu', 0), cpu.explodeOffset);
  assert.deepEqual(partTransform(cpu, 0, 'cpu', 1), [0, 0, 0]);
  const mid = partTransform(cpu, 0, 'cpu', 0.5);
  assert.equal(mid[1], cpu.explodeOffset[1] * 0.5);
});

test('high-detail pro PC BOM defines 22 ordered parts including cables, AIO, screws, and mesh', () => {
  assert.equal(proDesktopPcParts.length, 22);
  const ids = new Set(proDesktopPcParts.map((part) => part.id));
  assert.equal(ids.size, 22);
  proDesktopPcParts.forEach((part, index) => {
    assert.equal(part.order, index + 1);
    assert.ok(part.howTo.length > 10);
    assert.ok(part.fasteners.length > 3);
  });
  assert.equal(proPartById('cableAtx').group, 'wiring');
  assert.equal(proPartById('aioBlock').group, 'cooling');
  assert.equal(proPartById('screwSet').qty, 13);
});
