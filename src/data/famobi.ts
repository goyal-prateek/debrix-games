import type { Game } from './games';

// Candidates stay out of the public catalog until production-origin mobile review passes.
export const famobiCandidates: Game[] = [
  {
    slug: 'garden-bloom', title: 'Garden Bloom', categories: ['puzzle'], developer: 'Famobi', provider: 'famobi', providerGameId: 'garden-bloom',
    orientation: 'portrait', width: 600, height: 800,
    summary: 'Make a little room for something to bloom.',
    description: 'Swap colorful flowers to make matches, complete level goals, and help Lucy restore a garden. Plan around your remaining moves and look for larger matches to create useful power-ups.',
    controls: ['Swap flowers: drag a flower onto a neighboring cell.', 'Make a match: line up three or more flowers of the same color.', 'Complete the goal: collect the flowers shown before your moves run out.'],
    tip: 'Look at the level goal before making your next match.',
  },
  {
    slug: 'table-tennis-world-tour', title: 'Table Tennis World Tour', categories: ['sports'], developer: 'Famobi', provider: 'famobi', providerGameId: 'table-tennis-world-tour',
    orientation: 'landscape', width: 800, height: 600,
    summary: 'A small paddle. A world of competition.',
    description: 'Choose a country and play quick table-tennis matches against opponents from around the world. Move your paddle to return the ball, and vary the direction of your shot to find an opening.',
    controls: ['Choose a team: tap a country and continue.', 'Move your paddle: drag your finger across the playing area, or move your mouse.', 'Return the ball: guide the paddle into its path.', 'Aim your shot: change the direction of your paddle movement as you hit.'],
    tip: 'Stay near the center between returns so both sides remain within reach.',
  },
  {
    slug: 'neon-rider', title: 'Neon Rider', categories: ['racing', 'arcade'], developer: 'Famobi', provider: 'famobi', providerGameId: 'neon-rider',
    orientation: 'landscape', width: 800, height: 600,
    summary: 'Chase a clean landing in a neon world.',
    description: 'Ride a glowing motorbike over ramps and obstacles. Time your acceleration and aerial rotations, land on your wheels, and try to push your next run a little farther.',
    controls: ['Accelerate: press and hold the screen or left mouse button.', 'Rotate in the air: keep holding during a jump.', 'Stop rotating: release before landing.', 'Try again: tap the replay prompt after a crash.'],
    tip: 'A clean landing is more useful than one extra rotation.',
  },
  {
    slug: 'tower-smash-level', title: 'Tower Smash Level', categories: ['arcade'], developer: 'Famobi', provider: 'famobi', providerGameId: 'tower-smash-level',
    orientation: 'portrait', width: 600, height: 800,
    summary: 'Find an opening. Smash your way down.',
    description: 'Guide a bouncing ball down a rotating tower. Break colored platforms and pause before the black sections. Consecutive breaks build a temporary fire mode that can smash through more obstacles.',
    controls: ['Smash platforms: press and hold the screen or left mouse button.', 'Avoid black platforms: release and wait for a colored section.', 'Build fire mode: break several platforms in a row.', 'Try again: tap the replay prompt after a failed attempt.'],
    tip: 'Use short presses when the next safe opening is hard to see.',
  },
];
