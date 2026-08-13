import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import test from "node:test";

import { loadCorpus, normalizeCorpus } from "./corpus.mjs";

const fixtureUrl = new URL("../fixtures/policy-vectors-v0.1.json", import.meta.url);

function validCorpus() {
  return {
    version: "0.1.0",
    semantics:
      "valid_after inclusive; valid_until exclusive; exact target-selector matching; first failure wins",
    defaults: { amountUnit: "0x4d" },
    vectors: [
      {
        id: "SAPC-ALLOW-LARGE-FELT-001",
        expected: "Allow",
        policy: {
          chainId: "0x534e5f5345504f4c4941",
          policyId: "0x20000000000001",
          validAfter: "100",
          validUntil: "200",
          maxCalls: "1",
          maxTotalAmount: "1",
        },
        context: {
          chainId: "0x534e5f5345504f4c4941",
          policyId: "0x20000000000001",
          now: "100",
        },
        rules: [{ target: "0x20000000000001", selector: "0x20000000000002", maxAmount: "1" }],
        calls: [{ target: "0x20000000000001", selector: "0x20000000000002", amount: "1" }],
      },
    ],
  };
}

test("canonical strings preserve Starknet identifiers above JavaScript's safe integer range", () => {
  const corpus = normalizeCorpus(validCorpus());
  const [vector] = corpus.vectors;

  assert.equal(vector.rules[0].target, 9007199254740993n);
  assert.equal(vector.rules[0].selector, 9007199254740994n);
  assert.notEqual(vector.rules[0].target, vector.rules[0].selector);
});

test("numeric felt identifiers are rejected instead of rounded", () => {
  const raw = validCorpus();
  raw.vectors[0].rules[0].target = 9007199254740993;

  assert.throws(
    () => normalizeCorpus(raw),
    /vectors\[0\]\.rules\[0\]\.target must be a canonical lowercase hexadecimal string/,
  );
});

test("felt identifiers outside the Starknet field are rejected", () => {
  const raw = validCorpus();
  raw.vectors[0].calls[0].target =
    "0x800000000000011000000000000000000000000000000000000000000000001";

  assert.throws(
    () => normalizeCorpus(raw),
    /vectors\[0\]\.calls\[0\]\.target exceeds felt252/,
  );
});

test("time values must use canonical decimal strings", () => {
  const raw = validCorpus();
  raw.vectors[0].context.now = 100;

  assert.throws(
    () => normalizeCorpus(raw),
    /vectors\[0\]\.context\.now must be a canonical decimal string/,
  );
});

test("time values above u64 are rejected", () => {
  const raw = validCorpus();
  raw.vectors[0].policy.validUntil = "18446744073709551616";

  assert.throws(
    () => normalizeCorpus(raw),
    /vectors\[0\]\.policy\.validUntil exceeds u64/,
  );
});

test("amounts above u128 are rejected", () => {
  const raw = validCorpus();
  raw.vectors[0].calls[0].amount = "340282366920938463463374607431768211456";

  assert.throws(
    () => normalizeCorpus(raw),
    /vectors\[0\]\.calls\[0\]\.amount exceeds u128/,
  );
});

test("call-count limits above u32 are rejected", () => {
  const raw = validCorpus();
  raw.vectors[0].policy.maxCalls = "4294967296";

  assert.throws(
    () => normalizeCorpus(raw),
    /vectors\[0\]\.policy\.maxCalls exceeds u32/,
  );
});

test("the repository corpus uses the canonical portable encoding", async () => {
  const raw = JSON.parse(await readFile(fixtureUrl, "utf8"));

  assert.doesNotThrow(() => normalizeCorpus(raw));
});

test("the corpus digest is independent of CRLF and trailing newline count", async () => {
  const directory = await mkdtemp(join(tmpdir(), "sapc-corpus-line-endings-"));
  const canonical = `${JSON.stringify(validCorpus(), null, 2)}\n`;
  const variants = [canonical, canonical.replaceAll("\n", "\r\n"), `${canonical}\n`];
  const digests = [];

  for (const [index, text] of variants.entries()) {
    const path = join(directory, `corpus-${index}.json`);
    await writeFile(path, text);
    digests.push((await loadCorpus(pathToFileURL(path))).digest);
  }

  assert.equal(new Set(digests).size, 1);
});
