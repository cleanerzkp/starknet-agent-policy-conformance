import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, readdir, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import test from "node:test";

const execFileAsync = promisify(execFile);
const projectRoot = fileURLToPath(new URL("..", import.meta.url));
const PUBLIC_ROOT_FILES = new Set([
  ".gitattributes",
  ".gitignore",
  ".scarbignore",
  ".tool-versions",
  "EVIDENCE.md",
  "LICENSE",
  "MAINTAINER_VALIDATION_REQUEST.md",
  "OVERLAP.md",
  "README.md",
  "SECURITY.md",
  "SPEC.md",
  "Scarb.lock",
  "Scarb.toml",
  "THREAT_MODEL.md",
  "package.json",
]);

function isAllowedPublicPath(path) {
  return (
    PUBLIC_ROOT_FILES.has(path) ||
    path === ".github/workflows/ci.yml" ||
    path.startsWith("fixtures/") ||
    path.startsWith("scripts/") ||
    path.startsWith("src/")
  );
}

async function publicRepositoryPaths(directory = projectRoot, prefix = "") {
  const paths = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (
      !prefix &&
      (entry.name === ".git" ||
        entry.name === "node_modules" ||
        entry.name === "target" ||
        entry.name === "GRANT_APPLICATION_DRAFT.md")
    ) {
      continue;
    }
    if (entry.isSymbolicLink()) throw new Error(`public set contains a symlink: ${path}`);
    if (entry.isDirectory()) {
      paths.push(...(await publicRepositoryPaths(join(directory, entry.name), path)));
    } else {
      paths.push(path);
    }
  }
  return paths.sort();
}

async function npmPublishPaths() {
  const cache = await mkdtemp(join(tmpdir(), "sapc-release-cache-"));
  const { stdout } = await execFileAsync("npm", ["pack", "--dry-run", "--json"], {
    cwd: projectRoot,
    env: { ...process.env, NPM_CONFIG_CACHE: cache },
  });
  const [manifest] = JSON.parse(stdout);
  return manifest.files.map(({ path }) => path).sort();
}

test("the repository and package metadata keep the grant draft private", async () => {
  const [gitignore, packageJson, paths] = await Promise.all([
    readFile(new URL("../.gitignore", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8").then(JSON.parse),
    npmPublishPaths(),
  ]);

  assert.match(gitignore, /^GRANT_APPLICATION_DRAFT\.md$/m);
  assert.equal(packageJson.private, true);
  assert.ok(!paths.includes("GRANT_APPLICATION_DRAFT.md"));
});

test("the public repository set is restricted to reviewed files", async () => {
  const paths = await publicRepositoryPaths();

  assert.ok(paths.includes(".github/workflows/ci.yml"));
  assert.ok(paths.includes("SECURITY.md"));
  assert.ok(!paths.includes("GRANT_APPLICATION_DRAFT.md"));
  assert.deepEqual(paths.filter((path) => !isAllowedPublicPath(path)), []);
});

test("the npm publication set has no secret-bearing or private artifact names", async () => {
  const paths = await npmPublishPaths();
  const unsafeName = /(?:^|\/)(?:\.env(?:\.|$)|[^/]*\.(?:key|pem)|[^/]*(?:wallet|keystore)[^/]*)/i;

  assert.deepEqual(paths.filter((path) => unsafeName.test(path)), []);
});

test("the public repository set passes focused secret and personal-data scans", async () => {
  const paths = await publicRepositoryPaths();
  const privateMacPath = new RegExp(["/", "Users", "/"].join(""));
  const privateKeyBanner = new RegExp(
    ["-----BEGIN ", "PRIVATE", " KEY(?: BLOCK)?-----"].join(""),
  );
  const patterns = [
    ["private macOS path", privateMacPath],
    ["email address", /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i],
    ["PEM private key", privateKeyBanner],
    ["AWS access key", /\bAKIA[A-Z0-9]{16}\b/],
    ["GitHub token", /\bgh[pousr]_[A-Za-z0-9]{20,}\b/],
  ];
  const findings = [];

  for (const path of paths) {
    const source = await readFile(new URL(`../${path}`, import.meta.url), "utf8");
    for (const [label, pattern] of patterns) {
      if (pattern.test(source)) findings.push(`${path}: ${label}`);
    }
  }

  assert.deepEqual(findings, []);
});
