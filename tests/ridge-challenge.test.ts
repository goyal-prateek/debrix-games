import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSimulation, stepSimulation, STEP, pose } from '../src/games/ridge-run/physics.ts';
import { createTerrainChunk } from '../src/games/ridge-run/terrain.ts';

const flat = [{ x: -30, y: 0 }, { x: 250, y: 0 }];
test('lighter buggy can perform a full turn in either direction in the air', () => {
  for (const gas of [true, false]) {
    const sim = createSimulation(flat);
    assert.ok(sim.chassis.getMass() + sim.wheels.reduce((sum, w) => sum + w.getMass(), 0) < 2.4);
    for (const body of [sim.chassis, ...sim.wheels]) {
      const p = body.getPosition(); body.setPosition({ x: p.x, y: p.y + 25 });
    }
    for (let i = 0; i < 1.8 / STEP; i++) stepSimulation(sim, { gas, brake: !gas });
    assert.ok(sim.chassis.getAngle() * (gas ? 1 : -1) > Math.PI * 2);
  }
});

test('holding gas is no longer enough to cruise through the first kilometer', () => {
  const sim = createSimulation(undefined, 7);
  for (let tick = 0; tick < 5000 && sim.status === 'driving'; tick++) stepSimulation(sim, { gas: true, brake: false });
  assert.equal(sim.status, 'crashed');
  assert.ok(sim.distance > 20 && sim.distance < 400, `uncontrolled distance ${sim.distance}`);
});

test('suspended bridges have real moving planks, connected ends, and bounded sag', () => {
  const sim = createSimulation(undefined, 7);
  const unloaded = createSimulation(undefined, 7);
  const chunk = sim.chunks.get(3)!;
  assert.equal(chunk.kind, 'bridge');
  assert.ok(chunk.bridge);
  assert.equal(chunk.planks.length, 18);
  for (let i = 0; i < 180; i++) for (const run of [sim, unloaded]) stepSimulation(run, { gas: false, brake: false });
  const center = chunk.planks[9].body;
  const before = center.getPosition().y;
  const x = chunk.bridge!.start + 9;
  const delta = x - pose(sim.chassis, sim.origin).x;
  const dy = before + 1.2 - sim.chassis.getPosition().y;
  for (const body of [sim.chassis, ...sim.wheels]) {
    const p = body.getPosition(); body.setPosition({ x: p.x + delta, y: p.y + dy });
  }
  for (let i = 0; i < 120; i++) for (const run of [sim, unloaded]) stepSimulation(run, { gas: false, brake: false });
  assert.ok(Math.abs(center.getPosition().y - before) > 0.02, 'deck responds to car load');
  assert.ok(center.getPosition().y < unloaded.chunks.get(3)!.planks[9].body.getPosition().y - 0.08, 'loaded deck sags more than an unloaded deck');
  assert.ok(center.getPosition().y > -3.5);
  assert.equal(sim.status, 'driving');
  assert.ok(sim.grounded);
  assert.ok(Math.abs(sim.chassis.getAngle()) < 0.5);
});

test('bridge chunks are predictable with flat entry, exit and fuel recovery', () => {
  const chunk = createTerrainChunk(3, 7);
  assert.equal(chunk.kind, 'bridge');
  assert.equal(chunk.bridge!.start, 156);
  assert.equal(chunk.bridge!.end, 174);
  assert.equal(chunk.points[0].y, 0);
  assert.equal(chunk.points.at(-1)!.y, 0);
  assert.equal(chunk.fuel.y, 1.05);
});

test('falling below a bridge ends the run before the car can become stranded in the ravine', () => {
  const sim = createSimulation(undefined, 7);
  const delta = 165 - sim.chassis.getPosition().x;
  for (const body of [sim.chassis, ...sim.wheels]) {
    const p = body.getPosition(); body.setPosition({ x: p.x + delta, y: p.y - 6.1 });
  }
  stepSimulation(sim, { gas: false, brake: false });
  assert.equal(sim.status, 'crashed');
});
