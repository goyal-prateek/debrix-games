import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildGameUrl } from '../src/lib/providers/gamedistribution.ts';

const gameId = 'e96e6a02bc864891a5baa6fa26a9caea';

test('embeds the official game and exact page referrer without implying consent', () => {
  const page = 'https://sidequest.example/play/bubble-shooter-hd-2/?from=puzzle&x=1';
  const url = new URL(buildGameUrl(gameId, page));
  assert.equal(url.origin, 'https://html5.gamedistribution.com');
  assert.equal(url.pathname, `/${gameId}/`);
  assert.equal(url.searchParams.get('gd_sdk_referrer_url'), page);
  assert.equal(url.searchParams.has('gdpr-tracking'), false);
});

test('rejects malformed game identifiers and unsafe referrers', () => {
  for (const id of ['../escape', 'https://evil.example', '', `${gameId}?x=1`]) {
    assert.throws(() => buildGameUrl(id, 'https://sidequest.example/'));
  }
  for (const page of ['javascript:alert(1)', 'file:///etc/passwd', 'garbage', 'https://user:pass@example.com']) {
    assert.throws(() => buildGameUrl(gameId, page));
  }
});
