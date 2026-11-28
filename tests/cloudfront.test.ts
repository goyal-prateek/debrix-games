import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const handler = runInNewContext(`${readFileSync('infra/cloudfront/directory-index.js', 'utf8')}; handler;`);

test('CloudFront resolves Astro directory pages and preserves query parameters', () => {
  for (const [uri, expected] of [['/', '/index.html'], ['/games/', '/games/index.html'], ['/games', '/games/index.html'], ['/play/unknown/', '/play/unknown/index.html']]) {
    const request = { uri, querystring: { q: { value: 'racing' } } };
    const result = handler({ request });
    assert.equal(result.uri, expected);
    assert.equal(result.querystring, request.querystring);
  }
});

test('CloudFront leaves actual files and immutable asset paths unchanged', () => {
  for (const uri of ['/404.html', '/robots.txt', '/sitemap.xml', '/favicon.svg', '/_astro/client.hash.js', '/images/games/stack-ball.webp']) {
    assert.equal(handler({ request: { uri } }).uri, uri);
  }
});
