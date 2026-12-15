import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";

const tool = path.join(path.dirname(new URL(import.meta.url).pathname), "..", "skills", "riftspec-lifecycle", "scripts", "lessons.mjs");
const mkproj = () => fs.mkdtempSync(path.join(os.tmpdir(), "lessons-"));
const run = (cwd, ...args) => spawnSync("node", [tool, ...args], { encoding: "utf8", cwd });
const file = (p) => path.join(p, "_internal", "lessons.md");
const lines = (p) => fs.readFileSync(file(p), "utf8").split("\n").filter((l) => l.startsWith("- ["));
const today = new Date().toISOString().slice(0, 10);
const done = (p) => fs.rmSync(p, { recursive: true, force: true });

test("add creates a new lesson in the line grammar", () => {
  const p = mkproj();
  const r = run(p, "add", "x1", "pat", "ev");
  assert.equal(r.status, 0);
  assert.equal(r.stdout.trim(), `- [x1] pat | ev | seen: 1 (${today}) | watching`);
  assert.deepEqual(lines(p), [`- [x1] pat | ev | seen: 1 (${today}) | watching`]);
  assert.match(fs.readFileSync(file(p), "utf8"), /^# Lessons/);
  done(p);
});

test("adding the same id bumps count and date, keeping the pattern", () => {
  const p = mkproj();
  run(p, "add", "x1", "pat", "ev");
  const old = fs.readFileSync(file(p), "utf8").replace(`(${today})`, "(2020-01-01)");
  fs.writeFileSync(file(p), old);
  const r = run(p, "add", "x1", "other", "ev2");
  assert.equal(r.status, 0);
  assert.deepEqual(lines(p), [`- [x1] pat | ev; ev2 | seen: 2 (${today}) | watching`]);
  assert.doesNotMatch(r.stdout, /READY/);
  done(p);
});

test("third sighting prints READY", () => {
  const p = mkproj();
  run(p, "add", "x1", "pat", "ev");
  run(p, "add", "x1", "pat");
  const r = run(p, "add", "x1", "pat");
  assert.match(r.stdout, /seen: 3/);
  assert.match(r.stdout, /READY to promote/);
  done(p);
});

test("promote marks status promoted with the destination", () => {
  const p = mkproj();
  run(p, "add", "x1", "pat", "ev");
  const r = run(p, "promote", "x1", "steering");
  assert.equal(r.status, 0);
  assert.deepEqual(lines(p), [`- [x1] pat | ev | seen: 1 (${today}) | promoted→steering`]);
  done(p);
});

test("list shows all; list ready shows only watching lessons seen 3+ times", () => {
  const p = mkproj();
  run(p, "add", "a", "pa", "e");
  for (let i = 0; i < 3; i++) run(p, "add", "b", "pb", "e");
  for (let i = 0; i < 3; i++) run(p, "add", "c", "pc", "e");
  run(p, "promote", "c", "script");
  const all = run(p, "list").stdout.trim().split("\n");
  assert.equal(all.length, 3);
  const ready = run(p, "list", "ready").stdout.trim().split("\n");
  assert.equal(ready.length, 1);
  assert.match(ready[0], /^- \[b\] pb \| e \| seen: 3 /);
  done(p);
});

test("round-trip: lines written by add are parsed back by the next add", () => {
  const p = mkproj();
  run(p, "add", "a", "pa | not", "e");
  run(p, "add", "b", "pb", "eb");
  const r = run(p, "add", "b", "pb");
  assert.equal(lines(p).length, 2);
  assert.match(r.stdout, /seen: 2/);
  assert.match(lines(p)[0], /^- \[a\] /);
  done(p);
});

test("bad usage exits 2 with a usage line", () => {
  const p = mkproj();
  for (const args of [[], ["bogus"], ["add"], ["add", "id"], ["promote", "nope", "x"], ["promote"]]) {
    const r = run(p, ...args);
    assert.equal(r.status, 2, args.join(" "));
    assert.match(r.stderr, /usage/);
  }
  done(p);
});

test("repeated add preserves prior evidence history, deduplicates, and writes current script path", () => {
  const p = mkproj();
  try {
    run(p, "add", "h1", "pat", "ev1");
    run(p, "add", "h1", "pat", "ev2");
    run(p, "add", "h1", "pat", "ev2");
    run(p, "add", "h1", "pat", "ev3");
    assert.deepEqual(lines(p), [`- [h1] pat | ev1; ev2; ev3 | seen: 4 (${today}) | watching`]);

    // Empty initial evidence does not leave a leading semicolon
    run(p, "add", "h2", "pat2");
    run(p, "add", "h2", "pat2", "first-ev");
    assert.equal(lines(p)[1], `- [h2] pat2 | first-ev | seen: 2 (${today}) | watching`);

    // Very long evidence list trims oldest entries cleanly within cap
    for (let i = 0; i < 12; i++) run(p, "add", "h3", "pat3", `evidence-entry-${i}-${"x".repeat(30)}`);
    const h3 = lines(p)[2];
    const evCol = h3.split(" | ")[1];
    assert.ok(evCol.length <= 300, `expected trimmed evidence <= 300 chars, got ${evCol.length}`);
    assert.match(evCol, /evidence-entry-11-/);

    // Header references skills/riftspec-lifecycle/scripts/lessons.mjs
    const content = fs.readFileSync(file(p), "utf8");
    assert.match(content, /~\/\.agents\/skills\/riftspec-lifecycle\/scripts\/lessons\.mjs/);
    assert.doesNotMatch(content, /~\/\.agents\/scripts\/lessons\.mjs/);
  } finally {
    done(p);
  }
});

test("export-solution writes valid YAML-frontmatter Markdown in docs/solutions/<id>.md and marks lesson promoted", () => {
  const p = mkproj();
  try {
    run(p, "add", "wt-env-miss", "Worktrees miss untracked .env files", "auth run failed without .env");
    run(p, "add", "wt-env-miss", "Worktrees miss untracked .env files", "billing run failed on missing API key");

    const r = run(p, "export-solution", "wt-env-miss", "--area", "workflow", "--tags", "git,worktree");
    assert.equal(r.status, 0, r.stderr);

    const outPath = path.join(p, "docs", "solutions", "wt-env-miss.md");
    assert.ok(fs.existsSync(outPath), "docs/solutions/wt-env-miss.md should be created");
    assert.match(r.stdout.trim(), /docs\/solutions\/wt-env-miss\.md$/);

    const md = fs.readFileSync(outPath, "utf8");
    assert.match(md, /^---\n/);
    assert.match(md, /\ntitle: "Worktrees miss untracked \.env files"\n/);
    assert.match(md, /\narea: "workflow"\n/);
    assert.match(md, /\ntags: \[git, worktree\]\n/);
    assert.match(md, new RegExp(`\\ndate: ${today}\\n`));
    assert.match(md, /\nsource_lesson: "wt-env-miss"\n---\n/);
    assert.match(md, /## Pattern\n[\s\S]*Worktrees miss untracked \.env files/);
    assert.match(md, /## Evidence\n[\s\S]*auth run failed without \.env[\s\S]*billing run failed on missing API key/);
    assert.match(md, /## Prevention\n/);

    assert.deepEqual(lines(p), [
      `- [wt-env-miss] Worktrees miss untracked .env files | auth run failed without .env; billing run failed on missing API key | seen: 2 (${today}) | promoted→docs/solutions/wt-env-miss.md`,
    ]);
  } finally {
    done(p);
  }
});

test("export-solution supports custom --dir, default area/tags, unknown ID (exit 1), and missing ID (exit 2)", () => {
  const p = mkproj();
  try {
    const missing = run(p, "export-solution", "does-not-exist");
    assert.equal(missing.status, 1, "unknown lesson id should exit 1");
    assert.match(missing.stderr, /not found/i);

    const badUsage = run(p, "export-solution");
    assert.equal(badUsage.status, 2, "missing lesson id should exit 2");
    assert.match(badUsage.stderr, /usage/i);

    run(p, "add", "sol-custom", "Always quote YAML strings", "colon broke frontmatter");
    const r = run(p, "export-solution", "sol-custom", "--dir", "custom/solutions");
    assert.equal(r.status, 0, r.stderr);

    const outPath = path.join(p, "custom", "solutions", "sol-custom.md");
    assert.ok(fs.existsSync(outPath));
    const md = fs.readFileSync(outPath, "utf8");
    assert.match(md, /\narea: "general"\n/);
    assert.match(md, /\ntags: \[\]\n/);
    assert.deepEqual(lines(p), [
      `- [sol-custom] Always quote YAML strings | colon broke frontmatter | seen: 1 (${today}) | promoted→custom/solutions/sol-custom.md`,
    ]);
  } finally {
    done(p);
  }
});

test("export-solution rejects --dir escaping project root with exit 2", () => {
  const outer = mkproj();
  const p = path.join(outer, "proj");
  fs.mkdirSync(p, { recursive: true });
  try {
    run(p, "add", "sol-esc", "Keep exports inside repo", "path traversal check");
    for (const badDir of ["../outside", "sub/../../outside", path.join(outer, "outside-abs")]) {
      const r = run(p, "export-solution", "sol-esc", "--dir", badDir);
      assert.equal(r.status, 2, `expected exit 2 for --dir ${badDir}, got ${r.status}`);
      assert.match(r.stderr, /project root|escape|outside/i);
    }
    assert.deepEqual(lines(p), [
      `- [sol-esc] Keep exports inside repo | path traversal check | seen: 1 (${today}) | watching`,
    ]);
  } finally {
    done(outer);
  }
});
