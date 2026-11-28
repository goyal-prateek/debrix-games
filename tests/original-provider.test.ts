import { test } from "node:test";
import assert from "node:assert/strict";
import { buildOriginalUrl } from "../src/lib/providers/original.ts";
test("originals stay on the current origin and reject unknown games and unsafe origins", () => {
  assert.equal(
    buildOriginalUrl("merge-2048", "https://games.debrix.io"),
    "https://games.debrix.io/originals/merge-2048/",
  );
  assert.throws(() =>
    buildOriginalUrl("../elsewhere", "https://games.debrix.io"),
  );
  assert.throws(() => buildOriginalUrl("merge-2048", "javascript:alert(1)"));
});
