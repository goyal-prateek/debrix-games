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
  provider: 'gamedistribution';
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
