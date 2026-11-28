import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { originalGames } from '../src/data/originals.ts';
import { games, categories, gamesInCategory, searchGames, gameImage } from '../src/data/games.ts';

test('every game has a unique safe route, provider ID, local image and populated category', () => {
  assert.equal(new Set(games.map(game => game.slug)).size, games.length);
  assert.equal(new Set(games.map(game => game.providerGameId)).size, games.length);
  for (const game of games) {
    assert.match(game.slug, /^[a-z0-9-]+$/);
    assert.match(game.providerGameId, game.provider === 'original' ? /^[a-z0-9-]+$/ : /^[a-f0-9]{32}$/);
    assert.ok(existsSync(`public${gameImage(game)}`));
    assert.ok(game.categories.length > 0);
    for (const slug of game.categories) assert.ok(categories.some(category => category.slug === slug));
  }
  for (const category of categories) assert.ok(gamesInCategory(category.slug).length > 0);
});

test('search is case-insensitive, supports multiple words, and handles no matches', () => {
  assert.equal(searchGames('  MERGE   2048 ')[0]?.slug, 'merge-2048');
  assert.equal(searchGames('impossible title here').length, 0);
  assert.equal(searchGames('').length, games.length);
  assert.ok(searchGames('puzzle').every(game => game.categories.includes('puzzle')));
});

test('catalog games have a matching mobile review, provider source, and evidence from both engines', () => {
  const review = JSON.parse(readFileSync('docs/qa/catalog-mobile-verification.json', 'utf8'));
  for (const game of games) {
    const activeReview = game.provider === 'original' ? JSON.parse(readFileSync('docs/qa/originals/verification.json', 'utf8')) : review;
    const entry = activeReview.games.find((item: { slug: string }) => item.slug === game.slug);
    assert.ok(entry, `Missing mobile review: ${game.slug}`);
    assert.equal(entry.status, 'passed', `Mobile review did not pass: ${game.slug}`);
    assert.equal(entry.providerGameId, game.providerGameId, `Review is for a different game: ${game.slug}`);
    assert.ok(existsSync(entry.source), `Missing official source: ${game.slug}`);
    if (game.provider === 'original') assert.equal(entry.origin, 'https://games.debrix.io');
    else assert.equal(JSON.parse(readFileSync(entry.source, 'utf8')).md5, game.providerGameId, `Provider listing is for a different game: ${game.slug}`);
    for (const engine of ['chromium', 'webkit']) {
      assert.ok(entry[engine].observation, `Missing ${engine} observation: ${game.slug}`);
      assert.ok(existsSync(entry[engine].screenshot), `Missing ${engine} evidence: ${game.slug}`);
    }
  }
});

test('candidate originals have their full-size and mobile covers before release', () => {
  for (const game of originalGames) {
    const image = gameImage(game);
    assert.ok(existsSync(`public${image}`), `Missing candidate cover: ${game.slug}`);
    assert.ok(existsSync(`public${image.replace('.webp', '-small.webp')}`), `Missing mobile cover: ${game.slug}`);
    assert.ok(existsSync(`src/pages/originals/${game.slug}.astro`), `Missing candidate document: ${game.slug}`);
  }
});
