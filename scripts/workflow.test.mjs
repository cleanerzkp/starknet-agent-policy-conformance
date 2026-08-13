import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const workflowUrl = new URL("../.github/workflows/ci.yml", import.meta.url);

const CHECKOUT_SHA = "11bd71901bbe5b1630ceea73d27597364c9af683";
const SETUP_NODE_SHA = "49933ea5288caeca8642d1e84afbd3f7d6820020";
const SCARB_VERSION = "2.20.0";
const SCARB_LINUX_SHA256 =
  "7ec4f7afb34f41c1e16f4e2288aa23261b67e285bb9e2f9d436462b998eba44d";

async function workflow() {
  return readFile(workflowUrl, "utf8");
}

test("CI pins every external action to an immutable commit", async () => {
  const source = await workflow();
  const refs = [...source.matchAll(/^\s*uses: ([^@\s]+)@([^\s#]+)/gm)].map(
    ([, action, ref]) => ({ action, ref }),
  );

  assert.deepEqual(refs, [
    { action: "actions/checkout", ref: CHECKOUT_SHA },
    { action: "actions/setup-node", ref: SETUP_NODE_SHA },
  ]);
  assert.ok(refs.every(({ ref }) => /^[0-9a-f]{40}$/.test(ref)));
});

test("CI verifies the exact official Scarb 2.20.0 Linux archive digest", async () => {
  const source = await workflow();

  assert.match(source, new RegExp(`SCARB_VERSION: "${SCARB_VERSION}"`));
  assert.match(source, new RegExp(`SCARB_ARCHIVE_SHA256: ${SCARB_LINUX_SHA256}`));
  assert.match(source, /sha256sum --check --strict/);
  assert.match(source, /scarb-v\$\{SCARB_VERSION\}-x86_64-unknown-linux-gnu\.tar\.gz/);
});

test("CI is read-only, secret-independent, and runs every release gate", async () => {
  const source = await workflow();

  assert.match(source, /^permissions:\n  contents: read$/m);
  assert.match(source, /persist-credentials: false/);
  assert.doesNotMatch(source, /\bsecrets\./);
  assert.doesNotMatch(source, /\b(?:git push|npm publish|scarb publish|gh release|gh pr)\b/);

  for (const command of [
    "npm run check:generated",
    "npm test",
    "scarb --offline fmt --check",
    "scarb --offline build",
    "scarb --offline lint --test",
    "scarb --offline test",
    "npm run check:release",
  ]) {
    assert.ok(source.includes(command), `missing CI command: ${command}`);
  }
});
