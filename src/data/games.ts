import { originalGames } from './originals.ts';
import { releasedOriginalIds } from './releases.ts';
const categoryDefinitions = [
  { slug: 'puzzle', title: 'Puzzle', icon: 'grid', description: 'A little thinking goes a long way. Sort, merge, and match your way to a satisfying win.' },
  { slug: 'arcade', title: 'Arcade', icon: 'bolt', description: 'Simple to start. Hard to put down. Quick reactions and that one-more-go feeling.' },
  { slug: 'racing', title: 'Racing', icon: 'flag', description: 'Find your line, stick the landing, and chase a better time.' },
  { slug: 'sports', title: 'Sports', icon: 'ball', description: 'Line up a shot or take it to the hoop. A little friendly competition, right in your browser.' },
] as const;

export type CategorySlug = typeof categoryDefinitions[number]['slug'];
export type Game = {
  slug: string;
  title: string;
  categories: CategorySlug[];
  developer: string;
  provider: 'gamedistribution' | 'famobi' | 'original';
  providerGameId: string;
  orientation: 'portrait' | 'landscape';
  width: number;
  height: number;
  playerMinHeight?: number;
  summary: string;
  description: string;
  controls: string[];
  tip: string;
};

export const games: Game[] = originalGames.filter(game => releasedOriginalIds.includes(game.slug));
export const categories = categoryDefinitions.filter(category => games.some(game => game.categories.includes(category.slug)));

export const gamesInCategory = (slug: CategorySlug) => games.filter(game => game.categories.includes(slug));
export const categoryTitle = (slug: CategorySlug) => categoryDefinitions.find(category => category.slug === slug)!.title;
export const gameImage = (game: Game) => `/images/games/${game.slug}.webp`;
export const gamePath = (game: Game) => `/play/${game.slug}/`;
export const providerSource = (game: Game) => game.provider === 'original' ? '/about/#original-games' : game.provider === 'famobi' ? `https://games.famobi.com/${game.slug}` : `https://gamedistribution.com/games/${game.slug}/`;

export function searchGames(query: string): Game[] {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return games.filter(game => {
    const text = `${game.title} ${game.categories.join(' ')} ${game.summary} ${game.developer}`.toLowerCase();
    return words.every(word => text.includes(word));
  });
}
