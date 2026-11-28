import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildFamobiUrl } from '../src/lib/providers/famobi.ts';

test('Famobi embeds use only the official public game link', () => {
  assert.equal(buildFamobiUrl('table-tennis-world-tour'), 'https://play.famobi.com/table-tennis-world-tour');
});

test('Famobi rejects URL injection, query flags, and path traversal', () => {
  for (const id of ['', '../escape', '//evil.example', 'https://evil.example', 'a?affiliate=other', 'a#x', 'UPPER', 'a/b']) {
    assert.throws(() => buildFamobiUrl(id));
  }
});
