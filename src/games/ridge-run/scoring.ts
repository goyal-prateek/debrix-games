export type LandingAward = {
  id: number; points: number; flips: number; backflips: number; frontflips: number;
  airtime: number; age: number;
};
type Flight = { airtime: number; progress: number; direction: number; backflips: number; frontflips: number };
export type StuntState = {
  bonus: number; armed: boolean; groundTime: number; angle: number;
  flight: Flight | null; award: LandingAward | null; nextId: number;
};
type Sample = { angle: number; wheels: number; roof: boolean; alive: boolean };
const TURN = Math.PI * 2;
const EPSILON = 1e-9;
export const STUNT_POPUP_SECONDS = 1.8;
export const FLIP_POINTS = 250;
export const AIRTIME_RATE = 50;
export function createStunts(): StuntState {
  return { bonus: 0, armed: false, groundTime: 0, angle: 0, flight: null, award: null, nextId: 1 };
}

export function stepStunts(state: StuntState, sample: Sample, dt: number): StuntState {
  if (dt <= 0) return state;
  const next: StuntState = { ...state, angle: sample.angle,
    award: state.award && state.award.age + dt < STUNT_POPUP_SECONDS ? { ...state.award, age: state.award.age + dt } : null };
  if (!sample.alive || sample.roof || !Number.isFinite(sample.angle)) {
    return { ...next, armed: false, groundTime: 0, flight: null, award: null };
  }
  const safeGround = sample.wheels >= 2 && Math.cos(sample.angle) > 0.5;
  next.groundTime = safeGround ? state.groundTime + dt : 0;
  if (sample.wheels === 0 && state.armed) {
    const flight = { ...(state.flight ?? { airtime: 0, progress: 0, direction: 0, backflips: 0, frontflips: 0 }) };
    flight.airtime += dt;
    // Short signed deltas work with both unwrapped physics angles and ±pi wrapping.
    const delta = Math.atan2(Math.sin(sample.angle - state.angle), Math.cos(sample.angle - state.angle));
    if (Math.abs(delta) > EPSILON) {
      const direction = Math.sign(delta);
      if (direction !== flight.direction) flight.progress = 0;
      flight.direction = direction; flight.progress += Math.abs(delta);
      const flips = Math.floor((flight.progress + EPSILON) / TURN);
      if (direction > 0) flight.backflips += flips; else flight.frontflips += flips;
      flight.progress = Math.max(0, flight.progress - flips * TURN);
    }
    next.flight = flight;
  }
  if (next.groundTime + EPSILON >= 0.15) {
    next.armed = true;
    const flight = next.flight;
    if (flight && flight.airtime + EPSILON >= 0.4) {
      const flips = flight.backflips + flight.frontflips;
      const tenths = Math.floor((flight.airtime + EPSILON) * 10);
      const points = flips * FLIP_POINTS + tenths * (AIRTIME_RATE / 10);
      next.bonus += points;
      next.award = { id: next.nextId++, points, flips, backflips: flight.backflips,
        frontflips: flight.frontflips, airtime: tenths / 10, age: 0 };
    }
    next.flight = null;
  }
  return next;
}

export function awardLabel(award: LandingAward): string {
  const flip = award.backflips && award.frontflips ? 'Mixed flips' : award.backflips ? 'Backflip' : 'Frontflip';
  return `${award.flips ? `${flip}${award.flips > 1 ? ` ×${award.flips}` : ''} · ` : ''}${award.airtime.toFixed(1)}s airtime`;
}
