import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { execFile } from "node:child_process";
import test from "node:test";

const execFileAsync = promisify(execFile);

const NPM_ROOT_FILES = new Set([
  "LICENSE",
  "README.md",
  "SECURITY.md",
  "SPEC.md",
  "Scarb.lock",
  "Scarb.toml",
  "THREAT_MODEL.md",
  "package.json",
]);
const SCARB_ROOT_FILES = new Set([
  "VERSION",
  "VCS.json",
  "LICENSE",
  "README.md",
  "SECURITY.md",
  "SPEC.md",
  "Scarb.orig.toml",
  "Scarb.toml",
  "THREAT_MODEL.md",
  "package.json",
]);

function isAllowed(path, roots) {
  return (
    roots.has(path) ||
    path === ".gitattributes" ||
    path === ".github/workflows/ci.yml" ||
    path.startsWith("fixtures/") ||
    path.startsWith("scripts/") ||
    path.startsWith("src/")
  );
}

test("the npm publish set excludes private and generated-local artifacts", async () => {
  const cache = await mkdtemp(join(tmpdir(), "sapc-npm-cache-"));
  const { stdout } = await execFileAsync("npm", ["pack", "--dry-run", "--json"], {
    env: { ...process.env, NPM_CONFIG_CACHE: cache },
  });
  const [manifest] = JSON.parse(stdout);
  const paths = manifest.files.map(({ path }) => path).sort();

  assert.ok(paths.includes("src/generated_vectors.cairo"));
  assert.ok(paths.includes("scripts/corpus.mjs"));
  assert.ok(paths.includes(".gitattributes"));
  assert.ok(paths.includes(".github/workflows/ci.yml"));
  assert.ok(paths.includes("fixtures/policy-vectors-v0.1.json"));
  assert.ok(!paths.includes("GRANT_APPLICATION_DRAFT.md"));
  assert.ok(paths.every((path) => !path.startsWith("target/")));
  assert.deepEqual(paths.filter((path) => !isAllowed(path, NPM_ROOT_FILES)), []);
});

test("the Scarb package is restricted to the public source allowlist", async () => {
  const targetDir = await mkdtemp(join(tmpdir(), "sapc-scarb-package-"));
  const cacheDir = await mkdtemp(join(tmpdir(), "sapc-scarb-cache-"));
  const configDir = await mkdtemp(join(tmpdir(), "sapc-scarb-config-"));
  await execFileAsync("scarb", [
    "--offline",
    "--global-cache-dir",
    cacheDir,
    "--global-config-dir",
    configDir,
    "--target-dir",
    targetDir,
    "package",
    "--allow-dirty",
  ]);
  const { stdout } = await execFileAsync("scarb", [
    "--offline",
    "--global-cache-dir",
    cacheDir,
    "--global-config-dir",
    configDir,
    "--target-dir",
    targetDir,
    "package",
    "--allow-dirty",
    "--list",
  ]);
  const paths = stdout.trim().split("\n");

  assert.ok(paths.includes("src/generated_vectors.cairo"));
  assert.ok(paths.includes("fixtures/policy-vectors-v0.1.json"));
  assert.ok(paths.includes(".gitattributes"));
  assert.ok(paths.includes(".github/workflows/ci.yml"));
  assert.ok(!paths.includes("GRANT_APPLICATION_DRAFT.md"));
  assert.deepEqual(paths.filter((path) => !isAllowed(path, SCARB_ROOT_FILES)), []);
});
