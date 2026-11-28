import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSimulation, stepSimulation } from '../src/games/ridge-run/physics.ts';
import { createStunts, stepStunts, type StuntState } from '../src/games/ridge-run/scoring.ts';
const dt = 1 / 60;
function grounded(state: StuntState, frames = 15, angle = 0) {
  for (let i = 0; i < frames; i++) state = stepStunts(state, { angle, wheels: 2, roof: false, alive: true }, dt);
  return state;
}
function fly(state: StuntState, seconds: number, turns = 0) {
  const frames = Math.round(seconds / dt);
  for (let i = 1; i <= frames; i++) state = stepStunts(state, { angle: turns * Math.PI * 2 * i / frames, wheels: 0, roof: false, alive: true }, dt);
  return state;
}

test('spawn hover, wheelies and tiny contact bounces do not earn points', () => {
  let state = grounded(fly(createStunts(), 1));
  assert.equal(state.bonus, 0);
  state = grounded(fly(state, 0.2));
  assert.equal(state.bonus, 0);
  for (let i = 0; i < 120; i++) state = stepStunts(state, { angle: 0.6, wheels: 1, roof: false, alive: true }, dt);
  assert.equal(state.bonus, 0);
  assert.equal(state.flight, null);
});

test('airtime stays pending and banks once after an upright settled landing', () => {
  let state = fly(grounded(createStunts()), 1.2);
  assert.equal(state.bonus, 0);
  state = grounded(state, 1);
  assert.equal(state.bonus, 0);
  state = grounded(state);
  assert.equal(state.bonus, 60);
  assert.equal(state.award?.points, 60);
  assert.equal(state.award?.flips, 0);
  state = grounded(state, 120);
  assert.equal(state.bonus, 60);
  assert.equal(state.award, null);
});

test('full flips in either direction and multiple flips add to airtime points', () => {
  for (const turns of [1, -1, 2, -2]) {
    const state = grounded(fly(grounded(createStunts()), 2, turns), 15, turns * Math.PI * 2);
    assert.equal(state.award?.flips, Math.abs(turns));
    assert.equal(state.bonus, Math.abs(turns) * 250 + 100);
  }
});

test('partial turns, reversing half-turns and angular wrapping do not fabricate flips', () => {
  let state = grounded(createStunts());
  state = fly(state, 0.6, 0.5);
  for (let i = 1; i <= 36; i++) state = stepStunts(state, { angle: Math.PI * (1 - i / 36), wheels: 0, roof: false, alive: true }, dt);
  state = grounded(state);
  assert.equal(state.award?.flips, 0);
  let wrapped = grounded(createStunts());
  for (let i = 1; i <= 120; i++) {
    const angle = Math.atan2(Math.sin(i * Math.PI * 2 / 120), Math.cos(i * Math.PI * 2 / 120));
    wrapped = stepStunts(wrapped, { angle, wheels: 0, roof: false, alive: true }, dt);
  }
  wrapped = grounded(wrapped);
  assert.equal(wrapped.award?.flips, 1);
});

test('brief contacts keep one stunt pending; roof contact or a crash forfeits it', () => {
  let state = fly(grounded(createStunts()), 0.6);
  state = grounded(state, 1);
  state = grounded(fly(state, 0.6));
  assert.equal(state.bonus, 60);
  assert.equal(state.award?.id, 1);
  for (const [roof, alive] of [[true, true], [false, false]] as const) {
    let failed = fly(grounded(createStunts()), 2, 1);
    failed = stepStunts(failed, { angle: 0, wheels: 2, roof, alive }, dt);
    failed = grounded(failed);
    assert.equal(failed.bonus, 0);
    assert.equal(failed.award, null);
  }
});

test('score accumulates only in this state, and a paused clock freezes its popup', () => {
  let state = grounded(fly(grounded(createStunts()), 1));
  const first = state.bonus;
  assert.deepEqual(stepStunts(state, { angle: 0, wheels: 2, roof: false, alive: true }, 0), state);
  state = grounded(fly(state, 1));
  assert.equal(state.bonus, first * 2);
  assert.equal(state.award?.id, 2);
  assert.equal(createStunts().bonus, 0);
  assert.equal(createStunts().award, null);
});

test('completed turns stay earned when the player reverses direction for another full flip', () => {
  let state = fly(grounded(createStunts()), 2, 1.25);
  const start = Math.PI * 2 * 1.25;
  for (let i = 1; i <= 120; i++) state = stepStunts(state, { angle: start - Math.PI * 2 * i / 120, wheels: 0, roof: false, alive: true }, dt);
  // Continue down to an upright landing without another complete turn.
  for (let i = 1; i <= 30; i++) state = stepStunts(state, { angle: Math.PI / 2 * (1 - i / 30), wheels: 0, roof: false, alive: true }, dt);
  state = grounded(state);
  assert.equal(state.award?.backflips, 1);
  assert.equal(state.award?.frontflips, 1);
});

test('real physics flips bank only on landing, without duplicates, and a new run clears score', () => {
  for (const direction of [1, -1]) {
    const flat = [{ x: -30, y: 0 }, { x: 250, y: 0 }];
    const sim = createSimulation(flat);
    for (let i = 0; i < 60; i++) stepSimulation(sim, { gas: false, brake: false });
    for (const body of [sim.chassis, ...sim.wheels]) {
      const p = body.getPosition(); body.setPosition({ x: p.x, y: p.y + 5 }); body.setLinearVelocity({ x: 5, y: 8 });
    }
    let awarded = false;
    for (let i = 0; i < 300 && sim.status === 'driving'; i++) {
      const correction = (direction * (Math.PI * 2 + 0.3) - sim.chassis.getAngle()) * 5 - sim.chassis.getAngularVelocity() * 2;
      stepSimulation(sim, sim.grounded ? { gas: false, brake: false } : { gas: correction > 0.2, brake: correction < -0.2 });
      if (sim.stunts.award && !awarded) {
        awarded = true; assert.equal(sim.stunts.award.flips, 1); assert.ok(sim.grounded);
      }
      assert.equal(sim.score, sim.distance + sim.stunts.bonus);
    }
    assert.equal(sim.status, 'driving'); assert.ok(awarded); assert.ok(sim.stunts.bonus >= 350);
    const bonus = sim.stunts.bonus;
    for (let i = 0; i < 120; i++) stepSimulation(sim, { gas: false, brake: false });
    assert.equal(sim.stunts.bonus, bonus);
    assert.equal(createSimulation(flat).score, 0);
  }
});

test('a real upside-down landing cancels the airborne bonus before the run ends', () => {
  const sim = createSimulation([{ x: -30, y: 0 }, { x: 250, y: 0 }]);
  for (let i = 0; i < 60; i++) stepSimulation(sim, { gas: false, brake: false });
  const center = { ...sim.chassis.getPosition() };
  for (const body of [sim.chassis, ...sim.wheels]) {
    const p = body.getPosition();
    body.setTransform({ x: center.x - (p.x - center.x), y: center.y + 3 - (p.y - center.y) }, body.getAngle() + Math.PI);
  }
  for (let i = 0; i < 240 && sim.status === 'driving'; i++) stepSimulation(sim, { gas: false, brake: false });
  assert.equal(sim.status, 'crashed'); assert.equal(sim.stunts.bonus, 0); assert.equal(sim.stunts.award, null);
});
