export const categories = [
  { slug: 'puzzle', title: 'Puzzle', icon: 'grid', description: 'A little thinking goes a long way. Sort, merge, and match your way to a satisfying win.' },
  { slug: 'arcade', title: 'Arcade', icon: 'bolt', description: 'Simple to start. Hard to put down. Quick reactions and that one-more-go feeling.' },
  { slug: 'racing', title: 'Racing', icon: 'flag', description: 'Find your line, stick the landing, and chase a better time.' },
  { slug: 'sports', title: 'Sports', icon: 'ball', description: 'Line up a shot or take it to the hoop. A little friendly competition, right in your browser.' },
] as const;

export type CategorySlug = typeof categories[number]['slug'];
export type Game = {
  slug: string;
  title: string;
  categories: CategorySlug[];
  developer: string;
  provider: 'gamedistribution' | 'famobi';
  providerGameId: string;
  orientation: 'portrait' | 'landscape';
  width: number;
  height: number;
  summary: string;
  description: string;
  controls: string[];
  tip: string;
};

export const games: Game[] = [
  {
    slug: 'hexa-honey-sort', title: 'Hexa Honey Sort', categories: ['puzzle'],
    developer: 'Fantasy Realm', provider: 'gamedistribution', providerGameId: '4c0f6968cd5a4db1a713445b66e2bd80',
    orientation: 'landscape', width: 1280, height: 720,
    summary: 'Bring a little order to the honeycomb.',
    description: 'Place colorful stacks on a honeycomb board and watch matching tiles find each other. Groups of ten or more clear away and move you toward the level goal. With only so many empty spaces, a thoughtful placement can set up a satisfying chain.',
    controls: [
      'Place a stack: drag it onto an empty honeycomb cell.',
      'Combine tiles: place matching colors next to each other. They merge automatically.',
      'Clear a stack: collect 10 or more matching tiles together.',
    ],
    tip: 'Keep a few cells open. Space is just as useful as a big matching stack.',
  },
  {
    slug: 'basketball-stars', title: 'Basketball Stars', categories: ['sports', 'arcade'],
    developer: 'MadPuffers', provider: 'gamedistribution', providerGameId: '69d78d071f704fa183d75b4114ae40ec',
    orientation: 'landscape', width: 920, height: 480,
    summary: 'Big heads. Bigger three-pointers.',
    description: 'Pick a team and take to the court for quick basketball matches. Balance attacking runs with blocks and steals, and save your special shot for the right moment. A good choice when your break needs a little more competition.',
    controls: [
      'Move: press the Left or Right Arrow key.',
      'Jump: press the Up Arrow key.',
      'Block or fake a shot: press the Down Arrow key.',
      'Shoot or steal: press X.',
      'Use a supershot: press Z when it is charged.',
      'On mobile: tap the on-screen movement and action buttons.',
    ],
    tip: 'Playing on a phone? Turn it sideways or use Expand for more room around the court.',
  },
  {
    slug: 'moto-x3m-bike-race-game', title: 'Moto X3M Bike Race Game', categories: ['racing', 'arcade'],
    developer: 'MadPuffers', provider: 'gamedistribution', providerGameId: '5b0abd4c0faa4f5eb190a9a16d5a1b4c',
    orientation: 'landscape', width: 720, height: 480,
    summary: 'A few flips. A few spectacular landings.',
    description: 'Race a stunt bike through obstacle courses built for daring jumps and quick retries. Balance in the air, learn the hazards, and try to shave a little time off your run. Checkpoints keep the next attempt close at hand.',
    controls: [
      'Accelerate: hold the Up Arrow key.',
      'Brake: press the Down Arrow key.',
      'Balance the bike: press the Left or Right Arrow key.',
      'Restart at the last checkpoint: press Space.',
      'On mobile: use the on-screen throttle, brake, and balance buttons.',
    ],
    tip: 'Ease off before landing. A controlled landing often beats one extra flip.',
  },
  {
    slug: 'fruity-2048', title: 'Fruity 2048', categories: ['puzzle'],
    developer: 'Mad Data', provider: 'gamedistribution', providerGameId: 'cb94f21602c64dff95e347fdac3b0380',
    // The game adapts to portrait; verified with a touch swipe in the expanded player.
    orientation: 'portrait', width: 1024, height: 768,
    summary: 'Same clever puzzle. Freshly squeezed.',
    description: 'Slide the board to bring matching fruit together. Each pair becomes a bigger fruit, creating a bright twist on the classic merging puzzle. Plan a few moves ahead: the round ends when the board fills and no useful moves remain.',
    controls: [
      'Move the tiles: swipe up, down, left, or right.',
      'Merge fruit: slide two identical fruit tiles into each other.',
      'Keep playing: leave space for new tiles. A full board with no moves ends the round.',
    ],
    tip: 'Pick a corner for your biggest fruit and build the rest of your board around it.',
  },
  {
    slug: 'garden-tales-4', title: 'Garden Tales 4', categories: ['puzzle'],
    developer: 'SOFTGAMES', provider: 'gamedistribution', providerGameId: 'e27f5122f42b44239f4bb2a90feeed06',
    orientation: 'portrait', width: 800, height: 600,
    summary: 'A garden full of satisfying little matches.',
    description: 'Swap fruit, flowers, and plants to make colorful matches and work toward each level’s goal. The opening tutorial introduces the board one move at a time, and later levels add new obstacles and boosters. A cheerful puzzle for a break that can grow a little longer.',
    controls: [
      'Swap plants: drag one onto the neighboring square with your finger or mouse.',
      'Make a match: line up at least three plants of the same kind.',
      'Finish the level: collect the plants shown at the top before your moves run out.',
      'Follow the opening tutorial: tap to continue when prompted.',
    ],
    tip: 'Check the level goal first. A big match is most useful when it collects what you need.',
  },
  {
    slug: 'stack-ball', title: 'Stack Ball', categories: ['arcade'],
    developer: 'Online Games io', provider: 'gamedistribution', providerGameId: '5e3ad8d8da854ba5985ac78212520238',
    orientation: 'portrait', width: 460, height: 720,
    summary: 'Find an opening. Smash your way down.',
    description: 'Guide a bouncing ball down a rotating tower of platforms. Press and hold to break through colored sections, then release before you hit a black section. Quick attempts and a simple rhythm make every level an exercise in timing.',
    controls: [
      'Start: tap the screen when the game asks you to play.',
      'Smash colored platforms: press and hold the screen or left mouse button.',
      'Avoid black sections: release to stop smashing and wait for a safe opening.',
      'Try again: tap the replay prompt after a failed attempt.',
    ],
    tip: 'Short, controlled presses are safer than holding through a section you cannot see.',
  },
  {
    slug: 'drift-boss', title: 'Drift Boss', categories: ['racing', 'arcade'],
    developer: 'MarketJS', provider: 'gamedistribution', providerGameId: '0a8b51e5eaee42e7b4db83ca00afc92e',
    orientation: 'portrait', width: 1280, height: 720,
    summary: 'One touch. One very winding road.',
    description: 'Keep a little car on a narrow road that never seems to run straight. Hold to drift one way and release to drift the other, timing each turn before you reach the edge. A short interactive tutorial helps you find the rhythm before your first run.',
    controls: [
      'Learn the turns: follow the short touch tutorial on your first visit.',
      'Steer right: press and hold the screen or left mouse button.',
      'Steer left: release your finger or mouse button.',
      'Start a run: use the game’s Play button after the tutorial.',
    ],
    tip: 'Watch the next bend instead of the car. Change direction just before the turn.',
  },
  {
    slug: '8-ball-pro', title: '8 Ball Pro', categories: ['sports'],
    developer: 'Code This Lab srl', provider: 'gamedistribution', providerGameId: '20fa5406b00643128250478502fa5453',
    orientation: 'landscape', width: 1920, height: 1080,
    summary: 'Line up your angle. Make the break.',
    description: 'Take a turn at the pool table against the computer or a friend on the same device. Choose a difficulty, line up the cue, and control the power of each shot. The opening guide demonstrates aiming and shooting before the match begins.',
    controls: [
      'Choose a match: select the computer or a local friend, then choose a difficulty.',
      'Aim: drag across the table to rotate the cue.',
      'Shoot: pull the power slider on the left and release to launch the cue ball.',
      'Read or skip the tutorial: use its next or skip button before normal play.',
    ],
    tip: 'Turn your phone sideways or use Expand to give the aiming and power controls more room.',
  },
  {
    slug: 'soccer-random', title: 'Soccer Random', categories: ['sports', 'arcade'],
    developer: 'RHM Interactive', provider: 'gamedistribution', providerGameId: '308d826f20034d7b972f25258c8d0a44',
    orientation: 'portrait', width: 900, height: 600,
    summary: 'Tiny teams. Completely unpredictable goals.',
    description: 'Two wobbly players, one ball, and a field that changes between rounds. Jump and kick your way through chaotic little soccer matches against the computer or a local opponent. The simple controls leave plenty of room for lucky bounces.',
    controls: [
      'Start: tap Play, then choose one player or two players.',
      'On mobile: tap or hold the playing area to make your team jump and kick.',
      'On desktop: player one uses W; player two uses the Up Arrow key.',
      'Win a match: score five goals before the other team.',
    ],
    tip: 'Time your jump as the ball approaches. Holding continuously makes your next bounce harder to predict.',
  },
  {
    slug: 'moto-x3m-pool-party', title: 'Moto X3M Pool Party', categories: ['racing'],
    developer: 'MadPuffers', provider: 'gamedistribution', providerGameId: 'f804d079d19f44d3b951ead4588e974a',
    orientation: 'landscape', width: 720, height: 480,
    summary: 'Water slides, wild jumps, and a stunt bike.',
    description: 'Take Moto X3M’s quick retries and aerial balancing to a water-park obstacle course. Ride through ramps, floating hazards, and oversized pool toys while chasing a better time. On-screen controls make the bike playable with your thumbs.',
    controls: [
      'Choose a course: tap Play, then select an unlocked level.',
      'Accelerate: hold the on-screen throttle or Up Arrow key.',
      'Brake: use the brake button or Down Arrow key.',
      'Balance in the air: use the on-screen balance buttons or Left and Right Arrow keys.',
      'Retry after a crash: tap the game’s continue prompt.',
    ],
    tip: 'Balance before touching down. Landing on both wheels makes the next jump much easier.',
  },
];

export const gamesInCategory = (slug: CategorySlug) => games.filter(game => game.categories.includes(slug));
export const categoryTitle = (slug: CategorySlug) => categories.find(category => category.slug === slug)!.title;
export const gameImage = (game: Game) => `/images/games/${game.slug}.webp`;
export const gamePath = (game: Game) => `/play/${game.slug}/`;
export const providerSource = (game: Game) => `https://gamedistribution.com/games/${game.slug}/`;

export function searchGames(query: string): Game[] {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return games.filter(game => {
    const text = `${game.title} ${game.categories.join(' ')} ${game.summary} ${game.developer}`.toLowerCase();
    return words.every(word => text.includes(word));
  });
}
