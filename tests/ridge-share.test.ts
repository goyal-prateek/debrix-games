import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createScoreShare } from '../src/games/ridge-run/share.ts';

test('score sharing contains this run and a clean playable page URL', () => {
  const data = createScoreShare(1234, 456, 'https://games.debrix.io/originals/ridge-run/?score=99999#old-run');
  assert.equal(data.title, 'Ridge Run · Debrix Games');
  assert.equal(data.text, 'I scored 1,234 points over 456 m in Ridge Run! Can you beat my run?');
  assert.equal(data.url, 'https://games.debrix.io/originals/ridge-run/');
  assert.equal(createScoreShare(0, 0, data.url).text, 'I scored 0 points over 0 m in Ridge Run! Can you beat my run?');
});
