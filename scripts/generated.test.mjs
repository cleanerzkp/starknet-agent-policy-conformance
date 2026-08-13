import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import test from "node:test";

import { loadCorpus, renderCairoTests } from "./corpus.mjs";

const fixtureUrl = new URL("../fixtures/policy-vectors-v0.1.json", import.meta.url);
const generatedUrl = new URL("../src/generated_vectors.cairo", import.meta.url);
const execFileAsync = promisify(execFile);

async function formatCairo(source) {
  const directory = await mkdtemp(join(tmpdir(), "sapc-generated-format-"));
  const sourceDirectory = join(directory, "src");
  const path = join(sourceDirectory, "generated_vectors.cairo");
  await mkdir(sourceDirectory);
  await writeFile(
    join(directory, "Scarb.toml"),
    '[package]\nname = "sapc_generated_format"\nversion = "0.0.0"\nedition = "2024_07"\n',
  );
  await writeFile(join(sourceDirectory, "lib.cairo"), "mod generated_vectors;\n");
  await writeFile(path, source);
  await execFileAsync("scarb", ["fmt", "src/generated_vectors.cairo"], {
    cwd: directory,
  });
  return readFile(path, "utf8");
}

test("generated Cairo tests exactly match the formatted pinned JSON corpus", async () => {
  const { corpus, digest } = await loadCorpus(fixtureUrl);
  const expected = await formatCairo(renderCairoTests(corpus, digest));
  const actual = await readFile(generatedUrl, "utf8");

  assert.match(actual, new RegExp(`^// SHA-256: ${digest}$`, "m"));
  assert.equal(actual, expected);
});
