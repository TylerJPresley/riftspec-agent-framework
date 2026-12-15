// SPDX-License-Identifier: MIT
import { test, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const scriptPath = path.join(repoRoot, "scripts", "links-check.mjs");

const made = [];
function makeTmp(prefix = "links-check-") {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  made.push(dir);
  return dir;
}
after(() => {
  const root = path.resolve(os.tmpdir()) + path.sep;
  for (const d of made) {
    if (path.resolve(d).startsWith(root)) fs.rmSync(d, { recursive: true, force: true });
  }
});

function put(root, rel, content) {
  const abs = path.join(root, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content, "utf8");
  return abs;
}

function runCheck(rootDir) {
  return spawnSync(process.execPath, [scriptPath, "--root", rootDir], {
    cwd: repoRoot,
    encoding: "utf8",
  });
}

test("passes on valid relative links, local/cross-file anchors, inline-code headings, duplicate headings, and ignored code/external links", () => {
  const dir = makeTmp();
  put(
    dir,
    "README.md",
    [
      "# Demo Repo",
      "",
      "- [Why It Drift—and Fixes](#why-it-driftand-fixes)",
      "- [5. Disk Memory (`_internal/`) & Deterministic Scripts](#5-disk-memory-_internal--deterministic-scripts)",
      "- [Repeated](#repeated)",
      "- [Repeated Again](#repeated-1)",
      "- [`docs/guide.md`](docs/guide.md)",
      "- [Guide Section](docs/guide.md#usage--examples)",
      "- [Docs Folder](docs/)",
      "- [External](https://example.com/missing#nope)",
      "- [Mail](mailto:test@example.com)",
      "- Inline code ignored: `[fake](does-not-exist.md)` and `[bad](#nope)`",
      "",
      "```markdown",
      "[fenced-broken](does-not-exist.md)",
      "[fenced-anchor](#missing-anchor)",
      "```",
      "",
      "~~~md",
      "[tilde-broken](also-missing.md)",
      "~~~",
      "",
      "## Why It Drift—and Fixes",
      "",
      "### 5. Disk Memory (`_internal/`) & Deterministic Scripts",
      "",
      "## Repeated",
      "",
      "## Repeated",
      "",
    ].join("\n")
  );
  put(
    dir,
    "docs/guide.md",
    [
      "# Guide",
      "",
      "Back to [README](../README.md#5-disk-memory-_internal--deterministic-scripts).",
      "",
      "## Usage & Examples",
      "",
      "All good.",
      "",
    ].join("\n")
  );

  const r = runCheck(dir);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /links-check: OK/);
});

test("fails on broken local heading anchor with file:line diagnostic", () => {
  const dir = makeTmp();
  put(
    dir,
    "README.md",
    [
      "# Demo",
      "",
      "- [Quality Gate](#quality-gate)",
      "",
      "## Quality Gate & Testing",
      "",
    ].join("\n")
  );

  const r = runCheck(dir);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stderr, /README\.md:3:.*#quality-gate/);
});

test("fails on broken relative file link and broken cross-file anchor", () => {
  const dir = makeTmp();
  put(
    dir,
    "README.md",
    [
      "# Demo",
      "",
      "- [Missing](docs/nope.md)",
      "- [Bad Cross Anchor](docs/guide.md#does-not-exist)",
      "",
    ].join("\n")
  );
  put(dir, "docs/guide.md", "# Guide\n\n## Real Section\n");

  const r = runCheck(dir);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stderr, /README\.md:3:.*docs\/nope\.md/);
  assert.match(r.stderr, /README\.md:4:.*docs\/guide\.md#does-not-exist/);
});

test("in a git repo, scans tracked markdown files and skips _internal/, node_modules/, untracked files, and *.template.md", () => {
  const dir = makeTmp();
  execFileSync("git", ["init", "-q"], { cwd: dir });
  execFileSync("git", ["config", "user.email", "test@example.com"], { cwd: dir });
  execFileSync("git", ["config", "user.name", "Test"], { cwd: dir });

  put(dir, "README.md", "# Home\n\n- [Section](#section)\n\n## Section\n");
  put(dir, "assets/README.template.md", "# <name>\n\n[AGENTS.md](AGENTS.md)\n");
  put(dir, "_internal/notes.md", "[broken](missing-internal.md)\n");
  put(dir, "node_modules/pkg/README.md", "[broken](missing-nm.md)\n");
  put(dir, "untracked.md", "[broken](missing-untracked.md)\n");

  execFileSync("git", ["add", "README.md", "assets/README.template.md"], { cwd: dir });
  execFileSync("git", ["commit", "-q", "-m", "init"], { cwd: dir });

  const r = runCheck(dir);
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test("handles CommonMark backtick spans containing longer backtick runs, link-wrapped code headings, and double-backtick padding", () => {
  const dir = makeTmp();
  put(
    dir,
    "README.md",
    [
      "# CommonMark Edge Cases",
      "",
      "- [Link-wrapped code](#see-foo-here)",
      "- [Double-backtick padded](#use-bar-here)",
      "- Case A: `a ``` [fakeA](missingA.md)` end",
      "",
      "## See [`foo`](https://example.com) here",
      "",
      "## Use `` `bar` `` here",
      "",
    ].join("\n")
  );

  const r = runCheck(dir);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /links-check: OK/);
});
