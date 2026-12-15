import { test, after } from "node:test";
import assert from "node:assert";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const gateSrc = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "gate.mjs");
const made = [];
after(() => {
  const root = path.resolve(os.tmpdir()) + path.sep;
  for (const d of made) if (path.resolve(d).startsWith(root)) fs.rmSync(d, { recursive: true, force: true });
});

// A copy of gate.mjs in a fixture repo whose only test is the given source.
function runGate(testSource, { linksCheckSource = "" } = {}) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "gatefix-"));
  made.push(d);
  fs.mkdirSync(path.join(d, "scripts"));
  fs.copyFileSync(gateSrc, path.join(d, "gate.mjs"));
  fs.writeFileSync(path.join(d, "scripts", "steering-lint.mjs"), "");
  if (linksCheckSource !== null) {
    fs.writeFileSync(path.join(d, "scripts", "links-check.mjs"), linksCheckSource);
  }
  fs.writeFileSync(path.join(d, "scripts", "x.test.mjs"), testSource);
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const r = spawnSync(process.execPath, ["gate.mjs"], { cwd: d, env, encoding: "utf8" });
  return { ...r, d };
}

const record = `import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import { test } from "node:test";
fs.writeFileSync(path.join(import.meta.dirname, "seen-tmp"), os.tmpdir());
`;

test("a test that cleans up passes the gate, in a private temp directory that is removed", () => {
  const r = runGate(record + `test("ok", () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), "a-")); fs.rmSync(d, { recursive: true }); });`);
  assert.strictEqual(r.status, 0, r.stdout + r.stderr);
  const seen = fs.readFileSync(path.join(r.d, "scripts", "seen-tmp"), "utf8");
  assert.notStrictEqual(seen, os.tmpdir());
  assert.match(path.basename(seen), /^gate-/);
  assert.ok(!fs.existsSync(seen), "the gate's temp directory was not removed");
});

test("a test that leaves a temp directory fails the gate", () => {
  const r = runGate(record + `test("leak", () => { fs.mkdtempSync(path.join(os.tmpdir(), "leaky-")); });`);
  assert.strictEqual(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stderr, /left 1 temp entries: leaky-/);
  assert.ok(!fs.existsSync(fs.readFileSync(path.join(r.d, "scripts", "seen-tmp"), "utf8")));
});

test("gate fails when scripts/links-check.mjs exits non-zero", () => {
  const r = runGate(
    `import { test } from "node:test"; test("ok", () => {});`,
    { linksCheckSource: `console.error("broken link"); process.exit(1);` }
  );
  assert.strictEqual(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stderr, /gate: links-check failed/);
});

test("gate fails closed when scripts/links-check.mjs is missing", () => {
  const r = runGate(
    `import { test } from "node:test"; test("ok", () => {});`,
    { linksCheckSource: null }
  );
  assert.strictEqual(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stderr, /gate: links-check failed/);
});

const gateTemplateSrc = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "skills",
  "riftspec-lifecycle",
  "assets",
  "gate.template.mjs"
);

function runGateTemplate(checksJs) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "gatetmpl-"));
  made.push(d);
  let src = fs.readFileSync(gateTemplateSrc, "utf8");
  if (checksJs !== null) {
    src = src.replace(
      /const CHECKS = \[[\s\S]*?\];/,
      `const CHECKS = ${checksJs};`
    );
  }
  fs.writeFileSync(path.join(d, "gate.mjs"), src, "utf8");
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const started = Date.now();
  const r = spawnSync(process.execPath, ["gate.mjs"], { cwd: d, env, encoding: "utf8" });
  return { ...r, d, elapsedMs: Date.now() - started };
}

test("gate.template.mjs exits 1 when CHECKS is empty", () => {
  const r = runGateTemplate(null);
  assert.strictEqual(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stderr, /no checks declared/);
});

test("gate.template.mjs exits 0 when all configured checks pass", () => {
  const r = runGateTemplate(`[
    ['pass-1', process.execPath, ['-e', 'console.log("ok1")']],
    ['pass-2', process.execPath, ['-e', 'process.exit(0)']],
  ]`);
  assert.strictEqual(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /gate: pass-1/);
  assert.match(r.stdout, /gate: pass-2/);
  assert.match(r.stdout, /gate: all checks passed/);
});

test("gate.template.mjs exits 1 on failing command and reports exit code", () => {
  const r = runGateTemplate(`[
    ['fail-1', process.execPath, ['-e', 'process.exit(3)']],
    ['never-runs', process.execPath, ['-e', 'console.log("SHOULD_NOT_RUN")']],
  ]`);
  assert.strictEqual(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stderr, /gate: fail-1 failed \(exit 3\)/);
  assert.doesNotMatch(r.stdout, /SHOULD_NOT_RUN/);
});

test("gate.template.mjs exits 1 and reports spawn errors for missing commands", () => {
  const r = runGateTemplate(`[
    ['bad-bin', 'nonexistent-riftspec-command-xyz-9999', []],
  ]`);
  assert.strictEqual(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stderr, /gate: bad-bin failed to run:/);
});

test("gate.template.mjs triggers per-command timeout cleanly on a hung command", () => {
  const r = runGateTemplate(`[
    ['hung', process.execPath, ['-e', 'setTimeout(() => {}, 30000)'], 150],
  ]`);
  assert.strictEqual(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stderr, /gate: hung failed to run:.*ETIMEDOUT/);
  assert.ok(r.elapsedMs < 5000, `expected timeout well under 5000ms, took ${r.elapsedMs}ms`);
});
