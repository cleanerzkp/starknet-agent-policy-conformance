import { execFile } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { loadCorpus, renderCairoTests } from "./corpus.mjs";

const execFileAsync = promisify(execFile);
const projectRoot = fileURLToPath(new URL("..", import.meta.url));
const fixtureUrl = new URL("../fixtures/policy-vectors-v0.1.json", import.meta.url);
const outputUrl = new URL("../src/generated_vectors.cairo", import.meta.url);
const { corpus, digest } = await loadCorpus(fixtureUrl);

await writeFile(outputUrl, renderCairoTests(corpus, digest));
await execFileAsync("scarb", ["fmt", "src/generated_vectors.cairo"], {
  cwd: projectRoot,
});
