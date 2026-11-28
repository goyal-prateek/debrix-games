import {
  World,
  Box,
  Circle,
  Polygon,
  Chain,
  WheelJoint,
  Vec2,
  type Fixture,
  type Body,
  type Vec2Value,
} from "planck";

import { createBridge, type Plank } from './bridge.ts';
import { createStunts, stepStunts, type StuntState } from './scoring.ts';
import { CHUNK_LENGTH, createTerrainChunk, heightAt } from './terrain.ts';

export const STEP = 1 / 60;
export const FUEL_REFILL = 24;
export const WHEEL_RADIUS = 0.43;
export type DriveInput = { gas: boolean; brake: boolean };
export type RunStatus = "driving" | "crashed" | "fuelout" | "error";
export type Pose = { x: number; y: number; angle: number };
export const CHASSIS = [
  { x: -1.28, y: -0.18 },
  { x: 1.28, y: -0.18 },
  { x: 1.22, y: 0.15 },
  { x: 0.42, y: 0.62 },
  { x: -0.65, y: 0.62 },
  { x: -1.2, y: 0.2 },
];

type Chunk = ReturnType<typeof createTerrainChunk> & { body: Body; collected: boolean; pickupFixture?: Fixture; planks: Plank[] };
export type Simulation = {
  world: World; chassis: Body; wheels: Body[]; springs: WheelJoint[]; terrain: Vec2Value[];
  chunks: Map<number, Chunk>; seed: number; streaming: boolean; origin: number;
  activeChunk: number; retiredThrough: number; distance: number; grounded: boolean;
  roofTime: number; status: RunStatus; previous: Pose[]; fuel: number; emptyTime: number;
  pickupCount: number; pickupFlash: number;
  score: number; stunts: StuntState;
};
export function pose(body: Body, origin = 0): Pose {
  const { x, y } = body.getPosition();
  return { x: x + origin, y, angle: body.getAngle() };
}

export function createSimulation(terrain?: Vec2Value[], seed = Math.floor(Math.random() * 0x100000000)): Simulation {
  const world = new World({ gravity: { x: 0, y: -7.5 } });
  if (terrain) world.createBody().createFixture(new Chain(terrain, false), {
    friction: 0.9, userData: 'ground',
  });
  const chassis = world.createDynamicBody({
    position: { x: 3, y: 1.1 },
    angularDamping: 0.25,
    bullet: true,
  });
  chassis.createFixture(new Polygon(CHASSIS), {
    density: 0.75,
    friction: 0.35, filterCategoryBits: 2,
    filterGroupIndex: -1,
  });
  chassis.createFixture(new Box(0.48, 0.06, { x: -0.1, y: 0.66 }), {
    isSensor: true, filterCategoryBits: 2,
    filterGroupIndex: -1,
    userData: "roof",
  });
  const wheels = [-1, 1].map((x) => {
    const body = world.createDynamicBody({
      position: { x: 3 + x, y: 0.5 },
      bullet: true,
    });
    body.createFixture(new Circle(WHEEL_RADIUS), {
      density: 0.65,
      friction: 1.3, filterCategoryBits: 2,
      restitution: 0,
      filterGroupIndex: -1,
      userData: "tire",
    });
    return body;
  });
  const springs = wheels.map(
    (wheel) =>
      world.createJoint(
        new WheelJoint(
          {
            frequencyHz: 4.2,
            dampingRatio: 0.72,
            enableMotor: false,
            maxMotorTorque: 4.2,
            motorSpeed: -34,
          },
          chassis,
          wheel,
          wheel.getPosition(),
          { x: 0, y: 1 },
        ),
      )!,
  );
  const sim: Simulation = {
    world,
    chassis,
    wheels,
    springs,
    terrain: terrain ?? [], chunks: new Map(), seed, streaming: !terrain, origin: 0,
    activeChunk: Number.NaN, retiredThrough: -Infinity,
    fuel: 100, emptyTime: 0, pickupCount: 0, pickupFlash: 0,
    score: 0, stunts: createStunts(),
    distance: 0,
    grounded: false,
    roofTime: 0,
    status: "driving" as RunStatus,
    previous: [pose(chassis), ...wheels.map(wheel => pose(wheel))],
  };
  streamTerrain(sim);
  return sim;
}

function streamTerrain(sim: Simulation) {
  if (!sim.streaming) return;
  const local = sim.chassis.getPosition().x;
  if (Math.abs(local) > 512) {
    const shift = Math.trunc(local / 256) * 256;
    sim.world.shiftOrigin({ x: shift, y: 0 }); sim.origin += shift;
  }
  const index = Math.floor((sim.chassis.getPosition().x + sim.origin) / CHUNK_LENGTH);
  if (index === sim.activeChunk) return;
  sim.activeChunk = index;
  sim.retiredThrough = Math.max(sim.retiredThrough, index - 4);
  for (const [id, chunk] of sim.chunks) {
    if (id < index - 3 || id > index + 4) {
      if (chunk.collected && id >= 0) sim.retiredThrough = Math.max(sim.retiredThrough, id);
      for (const plank of chunk.planks) sim.world.destroyBody(plank.body);
      sim.world.destroyBody(chunk.body); sim.chunks.delete(id);
    }
  }
  for (let id = index - 3; id <= index + 4; id++) {
    if (sim.chunks.has(id)) continue;
    const data = createTerrainChunk(id, sim.seed);
    const body = sim.world.createBody();
    const chain = new Chain(data.points.map(p => ({ x: p.x - sim.origin, y: p.y })), false);
    const start = id * CHUNK_LENGTH;
    chain.setPrevVertex(new Vec2(start - 0.5 - sim.origin, heightAt(start - 0.5, sim.seed)));
    chain.setNextVertex(new Vec2(start + CHUNK_LENGTH + 0.5 - sim.origin, heightAt(start + CHUNK_LENGTH + 0.5, sim.seed)));
    body.createFixture(chain, { friction: 0.9, filterCategoryBits: 1, filterMaskBits: 2, userData: 'ground' });
    const collected = id < 0 || id <= sim.retiredThrough;
    const pickupFixture = collected ? undefined : body.createFixture(
      new Circle({ x: data.fuel.x - sim.origin, y: data.fuel.y }, 0.8), { isSensor: true, userData: id },
    );
    const planks = data.bridge ? createBridge(sim.world, body, data.bridge, sim.origin) : [];
    sim.chunks.set(id, { ...data, body, collected, pickupFixture, planks });
  }
  sim.terrain = [...sim.chunks.values()].sort((a, b) => a.index - b.index).flatMap(chunk => chunk.points);
}

export function stepSimulation(sim: Simulation, input: DriveInput) {
  if (sim.status !== "driving") return;
  streamTerrain(sim);
  for (const chunk of sim.chunks.values()) for (const plank of chunk.planks) plank.previous = pose(plank.body, sim.origin);
  sim.previous = [sim.chassis, ...sim.wheels].map(body => pose(body, sim.origin));
  sim.fuel = Math.max(0, sim.fuel - STEP * (1.4 + (input.gas && !input.brake ? 1.8 : 0)));
  sim.pickupFlash = Math.max(0, sim.pickupFlash - STEP);
  for (const spring of sim.springs) {
    spring.enableMotor((input.gas && sim.fuel > 0) || input.brake);
    spring.setMotorSpeed(input.brake ? 0 : -34);
    spring.setMaxMotorTorque(sim.grounded ? (input.brake ? 3.2 : 4.2) : 0.35);
  }
  if (!sim.grounded) {
    const pitch = Number(input.gas) - Number(input.brake);
    const spin = sim.chassis.getAngularVelocity();
    if (pitch * spin < 6)
      sim.chassis.applyTorque(pitch * sim.chassis.getInertia() * 14, true);
  }
  sim.world.step(STEP, 12, 6);
  const pickups = new Set<number>();
  const wheelContacts = new Set<Body>();
  let roof = false;
  sim.grounded = false;
  for (
    let contact = sim.world.getContactList();
    contact;
    contact = contact.getNext()
  ) {
    if (!contact.isTouching()) continue;
    const tags = [
      contact.getFixtureA().getUserData(),
      contact.getFixtureB().getUserData(),
    ];
    for (const tag of tags) if (typeof tag === 'number') pickups.add(tag);
    if (!tags.includes("ground")) continue;
    if (tags.includes("tire")) {
      sim.grounded = true;
      for (const fixture of [contact.getFixtureA(), contact.getFixtureB()]) {
        if (fixture.getUserData() === 'tire') wheelContacts.add(fixture.getBody());
      }
    }
    if (tags.includes("roof")) roof = true;
  }
  // Contacts are read after stepping; fixtures are removed after the contact walk.
  for (const id of pickups) {
    const chunk = sim.chunks.get(id);
    if (!chunk || chunk.collected) continue;
    chunk.collected = true;
    if (chunk.pickupFixture) chunk.body.destroyFixture(chunk.pickupFixture);
    chunk.pickupFixture = undefined;
    sim.fuel = Math.min(100, sim.fuel + FUEL_REFILL);
    sim.pickupCount++; sim.pickupFlash = 1.4;
  }
  const velocity = sim.chassis.getLinearVelocity();
  sim.emptyTime = sim.fuel === 0 && Math.hypot(velocity.x, velocity.y) < 0.35 ? sim.emptyTime + STEP : 0;
  sim.roofTime = roof ? sim.roofTime + STEP : 0;
  const p = sim.chassis.getPosition();
  const finitePose = [p.x, p.y, sim.chassis.getAngle()].every(Number.isFinite);
  if (finitePose) sim.distance = Math.max(sim.distance, Math.floor(p.x + sim.origin - 3));
  if (!finitePose)
    sim.status = "error";
  else if (sim.roofTime > 0.35 || p.y < -12 || [...sim.chunks.values()].some(chunk => chunk.bridge && p.x + sim.origin > chunk.bridge.start && p.x + sim.origin < chunk.bridge.end && p.y < -4.5))
    sim.status = "crashed";
  else if (sim.emptyTime >= 3) sim.status = "fuelout";
  sim.stunts = stepStunts(sim.stunts, { angle: sim.chassis.getAngle(), wheels: wheelContacts.size,
    roof, alive: sim.status === 'driving' }, STEP);
  sim.score = sim.distance + sim.stunts.bonus;
}

export function roadHeightAt(sim: Simulation, x: number) {
  const chunk = sim.chunks.get(Math.floor(x / CHUNK_LENGTH));
  if (chunk?.bridge && x >= chunk.bridge.start && x <= chunk.bridge.end) {
    const index = Math.max(0, Math.min(chunk.planks.length - 1, Math.floor(x - chunk.bridge.start)));
    return chunk.planks[index].body.getPosition().y + 0.1;
  }
  return heightAt(x, sim.seed);
}
