import { Box, RevoluteJoint, type World, type Body } from 'planck';
import type { BridgeSpan } from './terrain.ts';
import type { Pose } from './physics.ts';

export type Plank = { body: Body; halfLength: number; previous: Pose };
export function createBridge(world: World, ground: Body, span: BridgeSpan, origin: number): Plank[] {
  const count = 18;
  const points = Array.from({ length: count + 1 }, (_, i) => {
    const t = i / count;
    return { x: span.start + (span.end - span.start) * t - origin, y: -span.sag * 4 * t * (1 - t) - 0.1 };
  });
  const hinge = { enableLimit: true, lowerAngle: -0.3, upperAngle: 0.3,
    enableMotor: true, motorSpeed: 0, maxMotorTorque: 0.02 };
  let previous = ground;
  const planks = points.slice(0, -1).map((point, i): Plank => {
    const next = points[i + 1];
    const angle = Math.atan2(next.y - point.y, next.x - point.x);
    const halfLength = Math.hypot(next.x - point.x, next.y - point.y) / 2;
    const body = world.createDynamicBody({ position: { x: (point.x + next.x) / 2, y: (point.y + next.y) / 2 },
      angle, angularDamping: 0.65, linearDamping: 0.08 });
    // Planks meet through hinges; only the vehicle collides with the deck.
    body.createFixture(new Box(halfLength, 0.1), { density: 0.9, friction: 1.05, restitution: 0,
      filterCategoryBits: 4, filterMaskBits: 2, userData: 'ground' });
    world.createJoint(new RevoluteJoint(hinge, previous, body, point));
    previous = body;
    const p = body.getPosition();
    return { body, halfLength, previous: { x: p.x + origin, y: p.y, angle } };
  });
  world.createJoint(new RevoluteJoint(hinge, previous, ground, points.at(-1)!));
  return planks;
}
