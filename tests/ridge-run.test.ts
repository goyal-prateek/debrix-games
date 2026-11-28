import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSimulation, stepSimulation, STEP, pose, type DriveInput } from '../src/games/ridge-run/physics.ts';

const idle = { gas: false, brake: false };
const gas = { gas: true, brake: false };
function drive(sim: ReturnType<typeof createSimulation>, seconds: number, input: DriveInput = idle) {
  for (let i = 0; i < seconds / STEP; i++) stepSimulation(sim, input);
}
const flat = [{ x: -30, y: 0 }, { x: 250, y: 0 }];

test('suspension settles on its tires and remains numerically stable', () => {
  const sim = createSimulation(flat);
  drive(sim, 20);
  assert.ok(Math.abs(sim.chassis.getAngle()) < 0.05);
  assert.ok(sim.chassis.getPosition().y > 0.65);
  assert.ok(sim.chassis.getPosition().y < 1.3);
  assert.equal(sim.status, 'driving');
});

test('gas accelerates, coasting preserves momentum, and brakes stop without reversing', () => {
  const sim = createSimulation(flat);
  drive(sim, 1);
  drive(sim, 2, gas);
  const speed = sim.chassis.getLinearVelocity().x;
  assert.ok(speed > 4, `speed: ${speed}`);
  drive(sim, 0.5);
  assert.ok(sim.chassis.getLinearVelocity().x > speed * 0.6);
  drive(sim, 3, { gas: true, brake: true });
  assert.ok(Math.abs(sim.chassis.getLinearVelocity().x) < 0.15);
  drive(sim, 2, { gas: false, brake: true });
  assert.ok(Math.abs(sim.chassis.getLinearVelocity().x) < 0.15);
});

test('air pedals rotate the car in opposite directions without horizontal thrust', () => {
  for (const [input, sign] of [[gas, 1], [{ gas: false, brake: true }, -1]] as const) {
    const sim = createSimulation(flat);
    for (const body of [sim.chassis, ...sim.wheels]) {
      const p = body.getPosition();
      body.setPosition({ x: p.x, y: p.y + 20 });
    }
    drive(sim, 0.3, input);
    assert.ok(sim.chassis.getAngularVelocity() * sign > 0.2);
    const bodies = [sim.chassis, ...sim.wheels];
    const momentum = bodies.reduce((sum, body) => sum + body.getMass() * body.getLinearVelocity().x, 0);
    assert.ok(Math.abs(momentum) < 0.001, 'internal rotation must not create forward momentum');
    assert.equal(sim.status, 'driving');
  }
});

test('repeatable course can be climbed, jumped, and landed on without wheel separation', () => {
  const sim = createSimulation(undefined, 7);
  let airborne = false;
  let landed = false;
  for (let i = 0; i < 60 * 25 && sim.status === 'driving'; i++) {
    stepSimulation(sim, gas);
    if (i > 120 && !sim.grounded) airborne = true;
    if (airborne && sim.grounded) landed = true;
    for (const [index, wheel] of sim.wheels.entries()) {
      const anchor = sim.chassis.getWorldPoint({ x: index ? 1 : -1, y: -0.55 });
      assert.ok(Math.hypot(wheel.getPosition().x - anchor.x, wheel.getPosition().y - anchor.y) < 0.8);
    }
  }
  assert.ok(sim.distance > 40, `distance: ${sim.distance}`);
  assert.ok(airborne, 'course produces a jump');
  assert.ok(landed, 'car lands after the jump');
});

test('roof contact ends a run, ended runs freeze, and new simulations start fresh', () => {
  const sim = createSimulation(flat);
  sim.chassis.setTransform({ x: 3, y: 0.62 }, Math.PI);
  drive(sim, 2);
  assert.equal(sim.status, 'crashed');
  const x = sim.chassis.getPosition().x;
  drive(sim, 1, gas);
  assert.equal(sim.chassis.getPosition().x, x);
  assert.equal(createSimulation().distance, 0);
});

test('fuel cuts drive torque, permits coasting and ends an empty stationary run', () => {
  const sim = createSimulation(flat);
  drive(sim, 1);
  drive(sim, 1, gas);
  const x = sim.chassis.getPosition().x;
  sim.fuel = 0;
  drive(sim, 0.5, gas);
  assert.ok(sim.chassis.getPosition().x > x + 1);
  assert.ok(sim.springs.every(spring => !spring.isMotorEnabled()));
  const stopped = createSimulation(flat);
  drive(stopped, 1);
  stopped.fuel = 0;
  drive(stopped, 4);
  assert.equal(stopped.status, 'fuelout');
});

function moveTo(sim: ReturnType<typeof createSimulation>, x: number) {
  const delta = x - pose(sim.chassis, sim.origin).x;
  for (const body of [sim.chassis, ...sim.wheels]) {
    const p = body.getPosition(); body.setPosition({ x: p.x + delta, y: p.y });
  }
}

test('a pickup refills once, caps at a full tank, and is not restocked by backtracking', () => {
  const sim = createSimulation(undefined, 7);
  sim.fuel = 90;
  moveTo(sim, 45); drive(sim, 0.1);
  assert.equal(sim.pickupCount, 1);
  assert.ok(sim.fuel > 99 && sim.fuel <= 100);
  drive(sim, 0.2); assert.equal(sim.pickupCount, 1);
  moveTo(sim, 1000); stepSimulation(sim, idle);
  moveTo(sim, 45); drive(sim, 0.1);
  assert.equal(sim.pickupCount, 1);
});

test('streaming terrain and physics coordinates remain bounded far beyond the old finish', () => {
  const sim = createSimulation(undefined, 9);
  for (let x = 1000; x <= 20000; x += 500) {
    moveTo(sim, x); stepSimulation(sim, idle);
    assert.ok(Math.abs(sim.chassis.getPosition().x) <= 512);
    assert.ok(Math.abs(pose(sim.chassis, sim.origin).x - x) < 2);
    assert.ok(sim.chunks.size <= 8);
    const planks = [...sim.chunks.values()].reduce((sum, chunk) => sum + chunk.planks.length, 0);
    const bridges = [...sim.chunks.values()].filter(chunk => chunk.bridge).length;
    assert.equal(sim.world.getBodyCount(), 3 + sim.chunks.size + planks);
    assert.equal(sim.world.getJointCount(), 2 + planks + bridges);
    assert.ok(sim.world.getBodyCount() <= 47);
    assert.ok(sim.terrain[0].x < x - 90);
    assert.ok(sim.terrain.at(-1)!.x > x + 90);
    assert.equal(sim.status, 'driving');
  }
  assert.ok(sim.distance > 19000);
});

test('stock car can traverse 32 seeded routes and collect fuel beyond two kilometers', () => {
  for (let seed = 0; seed < 32; seed++) {
    const sim = createSimulation(undefined, seed);
    for (let tick = 0; tick < 24000 && sim.status === 'driving' && sim.distance < 2500; tick++) {
      const correction = -(sim.chassis.getAngle() * 4 + sim.chassis.getAngularVelocity() * 2);
      stepSimulation(sim, sim.grounded ? gas : { gas: correction > 0.2, brake: correction < -0.2 });
    }
    assert.ok(sim.distance >= 2500, `seed ${seed}: ${sim.status} at ${sim.distance}m`);
    assert.ok(sim.pickupCount >= 40);
    assert.ok(sim.fuel >= 0 && sim.fuel <= 100);
  }
});

test('coasting into a fuel can rescues an empty tank and restores drive', () => {
  const sim = createSimulation(undefined, 7);
  drive(sim, 2, gas); sim.fuel = 0; moveTo(sim, 45);
  drive(sim, 0.1, gas);
  assert.equal(sim.pickupCount, 1);
  assert.ok(sim.fuel > 23);
  assert.ok(sim.springs.every(spring => spring.isMotorEnabled()));
  assert.equal(sim.status, 'driving');
});

test('a collected can ahead of the retained window does not respawn after a long backtrack', () => {
  const sim = createSimulation(undefined, 7);
  moveTo(sim, 8 * 48 + 45); drive(sim, 0.1);
  assert.equal(sim.pickupCount, 1);
  moveTo(sim, 3 * 48); stepSimulation(sim, idle);
  moveTo(sim, 8 * 48 + 45); drive(sim, 0.1);
  assert.equal(sim.pickupCount, 1);
});
