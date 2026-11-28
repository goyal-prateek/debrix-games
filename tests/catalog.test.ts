import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { games, categories, gamesInCategory, searchGames, gameImage } from '../src/data/games.ts';

test('every game has a unique safe route, provider ID, local image and populated category', () => {
  assert.equal(new Set(games.map(game => game.slug)).size, games.length);
  assert.equal(new Set(games.map(game => game.providerGameId)).size, games.length);
  for (const game of games) {
    assert.match(game.slug, /^[a-z0-9-]+$/);
    assert.match(game.providerGameId, /^[a-f0-9]{32}$/);
    assert.ok(existsSync(`public${gameImage(game)}`));
    assert.ok(game.categories.length > 0);
    for (const slug of game.categories) assert.ok(categories.some(category => category.slug === slug));
  }
  for (const category of categories) assert.ok(gamesInCategory(category.slug).length > 0);
});

test('search is case-insensitive, supports multiple words, and handles no matches', () => {
  assert.equal(searchGames('  HEXA   honey ')[0]?.slug, 'hexa-honey-sort');
  assert.equal(searchGames('impossible title here').length, 0);
  assert.equal(searchGames('').length, games.length);
  assert.ok(searchGames('puzzle').every(game => game.categories.includes('puzzle')));
});
