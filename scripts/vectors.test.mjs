import assert from "node:assert/strict";
import test from "node:test";

import { evaluateVector, loadCorpus } from "./corpus.mjs";

const fixtureUrl = new URL("../fixtures/policy-vectors-v0.1.json", import.meta.url);
const { corpus } = await loadCorpus(fixtureUrl);

test("corpus metadata is versioned", () => {
  assert.equal(corpus.version, "0.1.0");
  assert.equal(corpus.vectors.length, 27);
});

test("vector IDs are unique", () => {
  const ids = corpus.vectors.map(({ id }) => id);
  assert.equal(new Set(ids).size, ids.length);
});

for (const vector of corpus.vectors) {
  test(`${vector.id} returns ${vector.expected}`, () => {
    assert.equal(evaluateVector(vector), vector.expected);
  });
}
