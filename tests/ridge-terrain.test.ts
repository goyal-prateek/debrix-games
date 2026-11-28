import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHUNK_LENGTH, createTerrainChunk, heightAt } from '../src/games/ridge-run/terrain.ts';

test('terrain is repeatable, joins at a flat surface and leaves pickups on recovery ground', () => {
  for (const seed of [1, 7, 99, 0xffffffff]) {
    for (let index = -2; index < 70; index++) {
      const chunk = createTerrainChunk(index, seed);
      assert.deepEqual(chunk, createTerrainChunk(index, seed));
      assert.equal(chunk.points[0].y, 0);
      assert.equal(chunk.points.at(-1)!.y, 0);
      assert.equal(chunk.points.at(-1)!.x, (index + 1) * CHUNK_LENGTH);
      assert.equal(heightAt(chunk.fuel.x - 3, seed), 0);
      assert.equal(heightAt(chunk.fuel.x + 2, seed), 0);
      assert.equal(chunk.fuel.y, 1.05);
      if (chunk.bridge) {
        assert.ok(chunk.points.every(p => p.y >= -7));
        assert.equal(chunk.bridge.end - chunk.bridge.start, 18);
        continue;
      }
      for (let i = 1; i < chunk.points.length; i++) {
        const slope = (chunk.points[i].y - chunk.points[i - 1].y) / 0.5;
        assert.ok(Math.abs(slope) < 0.7, `slope ${slope} at ${index}`);
        if (i > 1) {
          const curvature = (chunk.points[i].y - 2 * chunk.points[i - 1].y + chunk.points[i - 2].y) / 0.25;
          assert.ok(Math.abs(curvature) < 0.25, `curvature ${curvature} at ${index}`);
        }
      }
    }
  }
});

test('opening is gentle and identical across seeds; difficulty increases to a bounded plateau', () => {
  assert.deepEqual(createTerrainChunk(0, 1), createTerrainChunk(0, 22));
  const opening = Math.max(...createTerrainChunk(0, 1).points.map(p => p.y));
  assert.ok(opening <= 1.1);
  assert.ok(createTerrainChunk(15, 1).difficulty > createTerrainChunk(2, 1).difficulty);
  assert.equal(createTerrainChunk(10000, 1).difficulty, 1);
  const later = Array.from({ length: 30 }, (_, i) => Math.max(...createTerrainChunk(i + 20, 7).points.map(p => p.y)));
  assert.ok(later.some(height => height > 3));
  assert.ok(later.every(height => height <= 4.4));
});
