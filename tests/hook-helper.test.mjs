import { test, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";

// Every temp directory a test makes is removed when the file finishes (tmp-hygiene.test.mjs guards this).
const madeDirs = [];
function mk(prefix) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  madeDirs.push(d);
  return d;
}
after(() => {
  const root = path.resolve(os.tmpdir()) + path.sep;
  for (const d of madeDirs) if (path.resolve(d).startsWith(root)) fs.rmSync(d, { recursive: true, force: true });
});

const here = path.dirname(new URL(import.meta.url).pathname);
const tool = path.join(path.dirname(new URL(import.meta.url).pathname), "..", "skills", "riftspec-lifecycle", "scripts", "hook-helper.mjs");

const tmp = () => mk("hook-");
const run = (mode, input, cwd) => {
  const r = spawnSync("node", [tool, mode], { input, cwd, encoding: "utf8" });
  return { code: r.status, out: r.stdout, err: r.stderr };
};
const put = (dir, rel, text) => {
  const f = path.join(dir, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, text);
  return f;
};
// CLEAN is the skill's own bundled example, which lints with no warning; FLAGGED is a stack missing its Structure layer.
const CLEAN = fs.readFileSync(path.join(here, "..", "skills", "riftspec-blueprints", "references", "riftspec-blueprints-example.md"), "utf8");
const FLAGGED = "## Layer 1: Vision\nScope: x\n";
const post = (dir, tool_input) => JSON.stringify({ hook_event_name: "PostToolUse", cwd: dir, tool_name: "fs_write", tool_input });

test("handoff prints header and content", () => {
  const d = tmp();
  put(d, "_internal/handoff.md", "CANARY-7731\n");
  const r = run("handoff", JSON.stringify({ cwd: d }), "/");
  assert.equal(r.code, 0);
  assert.match(r.out, /handoff/i);
  assert.match(r.out, /CANARY-7731/);
  assert.doesNotMatch(r.out, /truncated/);
});

test("handoff missing prints nothing, exit 0", () => {
  const d = tmp();
  const r = run("handoff", JSON.stringify({ cwd: d }), "/");
  assert.equal(r.code, 0);
  assert.equal(r.out, "");
});

test("handoff over 6000 chars is cut with a truncated line", () => {
  const d = tmp();
  put(d, "_internal/handoff.md", "a".repeat(6000) + "ZZZEND");
  const r = run("handoff", JSON.stringify({ cwd: d }), "/");
  assert.equal(r.code, 0);
  assert.match(r.out, /truncated, read the file/);
  assert.doesNotMatch(r.out, /ZZZEND/);
  assert.ok(r.out.includes("a".repeat(6000)));
});

test("handoff with bad or empty STDIN falls back to process cwd", () => {
  const d = tmp();
  put(d, "_internal/handoff.md", "FROM-PROCESS-CWD");
  for (const input of ["not json{", ""]) {
    const r = run("handoff", input, d);
    assert.equal(r.code, 0);
    assert.match(r.out, /FROM-PROCESS-CWD/);
  }
});

test("lint clean blueprint.md exits 0", () => {
  const d = tmp();
  put(d, "blueprint.md", CLEAN);
  const r = run("lint", post(d, { path: "blueprint.md" }), "/");
  assert.equal(r.code, 0);
});

test("lint flagged blueprint.md exits 1 with output on stdout and stderr", () => {
  const d = tmp();
  put(d, "blueprint.md", FLAGGED);
  const r = run("lint", post(d, { path: "blueprint.md" }), "/");
  assert.equal(r.code, 1);
  assert.match(r.err, /layer-heading/);
  assert.match(r.out, /layer-heading/);
});

test("lint matches names ending -blueprint.md and tool_input.file_path", () => {
  const d = tmp();
  const f = put(d, "docs/app-blueprint.md", FLAGGED);
  const r = run("lint", post(d, { file_path: f }), "/");
  assert.equal(r.code, 1);
});

test("lint ignores notes.md silently", () => {
  const d = tmp();
  put(d, "notes.md", FLAGGED);
  const r = run("lint", post(d, { path: "notes.md" }), "/");
  assert.equal(r.code, 0);
  assert.equal(r.out + r.err, "");
});

test("lint of an rsb- file lints its whole folder", () => {
  const d = tmp();
  const ex = path.join(here, "..", "skills", "riftspec-blueprints", "references", "riftspec-blueprints-example-todo-app");
  for (const n of fs.readdirSync(ex)) if (n.startsWith("rsb-")) put(d, "stack/" + n, fs.readFileSync(path.join(ex, n), "utf8"));
  assert.equal(run("lint", post(d, { path: "stack/rsb-vision.md" }), "/").code, 0);
  put(d, "stack/rsb-structure.md", "## Layer 1: Vision\nScope: x\n");
  assert.equal(run("lint", post(d, { path: "stack/rsb-vision.md" }), "/").code, 1);
});

test("lint on a missing blueprint exits 0", () => {
  const d = tmp();
  const r = run("lint", post(d, { path: "blueprint.md" }), "/");
  assert.equal(r.code, 0);
});

test("guard blocks secret paths with exit 2 and allows safe paths including .env templates", () => {
  const blockedPaths = [
    ".env",
    "config/.env.local",
    ".env.production",
    "certs/server.pem",
    "tls/private.key",
    "store.p12",
    "cert.pfx",
    "trust.jks",
    "id_rsa",
    "keys/id_rsa.pub",
    "id_ed25519",
    "secrets/credentials.json",
    "/home/user/.aws/credentials",
    "/home/user/.aws/config",
    ".aws/sso/cache/token.json",
    "/home/user/.ssh/config",
    ".gnupg/secring.gpg",
  ];
  for (const p of blockedPaths) {
    const r = run("guard", JSON.stringify({ tool_name: "read_file", tool_input: { file_path: p } }), "/");
    assert.equal(r.code, 2, `expected exit 2 for secret path ${p}, got ${r.code} (err=${r.err})`);
    assert.match(r.err, /blocked|secret/i, `expected clear stderr reason for ${p}`);
  }

  // Also supports `tool` + `input.path` shape
  const altShape = run("guard", JSON.stringify({ tool: "write", input: { path: ".env" } }), "/");
  assert.equal(altShape.code, 2);
  assert.match(altShape.err, /blocked|secret/i);

  const safePaths = [
    ".env.example",
    "deploy/.env.sample",
    ".env.template",
    "src/app.mjs",
    "README.md",
    "tests/env.test.mjs",
  ];
  for (const p of safePaths) {
    const r = run("guard", JSON.stringify({ tool_name: "read_file", tool_input: { path: p } }), "/");
    assert.equal(r.code, 0, `expected exit 0 for safe path ${p}, got ${r.code} (err=${r.err})`);
  }
});

test("guard blocks destructive shell commands with exit 2 and allows safe shell commands", () => {
  const blockedCmds = [
    "git push --force",
    "git push -f",
    "git push origin main --force",
    "git reset --hard",
    "git reset --hard HEAD~1",
    "git clean -f",
    "git clean -fd",
    "git clean -fx",
    "git clean -df",
    "sudo rm -rf /tmp/foo",
    "echo ok && sudo apt update",
    "ls; sudo id",
    "cat a | sudo tee /etc/foo",
  ];
  for (const command of blockedCmds) {
    const r = run("guard", JSON.stringify({ tool_name: "Bash", tool_input: { command } }), "/");
    assert.equal(r.code, 2, `expected exit 2 for command "${command}", got ${r.code} (err=${r.err})`);
    assert.match(r.err, /blocked|destructive/i, `expected clear stderr reason for "${command}"`);
  }

  // Also supports `tool` + `input.cmd` shape
  const altShape = run("guard", JSON.stringify({ tool: "shell", input: { cmd: "git reset --hard" } }), "/");
  assert.equal(altShape.code, 2);
  assert.match(altShape.err, /blocked|destructive/i);

  const safeCmds = [
    "git status",
    "node gate.mjs",
    "git push origin feature/my-fix",
    "git reset --soft HEAD~1",
    "git clean -n",
    "grep sudo README.md",
  ];
  for (const command of safeCmds) {
    const r = run("guard", JSON.stringify({ tool_name: "Bash", tool_input: { command } }), "/");
    assert.equal(r.code, 0, `expected exit 0 for safe command "${command}", got ${r.code} (err=${r.err})`);
  }
});

test("hooks/riftspec-handoff-start.json is a valid SessionStart hook template invoking hook-helper.mjs handoff", () => {
  const hookPath = path.join(here, "..", "hooks", "riftspec-handoff-start.json");
  assert.ok(fs.existsSync(hookPath), "hooks/riftspec-handoff-start.json must exist");
  const parsed = JSON.parse(fs.readFileSync(hookPath, "utf8"));
  assert.equal(parsed.version, "v1");
  assert.ok(Array.isArray(parsed.hooks) && parsed.hooks.length === 1);
  assert.equal(parsed.hooks[0].name, "riftspec-handoff-start");
  assert.equal(parsed.hooks[0].trigger, "SessionStart");
  assert.equal(parsed.hooks[0].action?.type, "command");
  assert.match(
    parsed.hooks[0].action?.command ?? "",
    /^node ~\/\.(?:kiro|agents)\/skills\/riftspec-lifecycle\/scripts\/hook-helper\.mjs handoff$/
  );
  assert.ok(typeof parsed.hooks[0].timeout === "number" && parsed.hooks[0].timeout > 0);
});

test("hooks/riftspec-guard-pretool.json is a valid PreToolUse hook template invoking hook-helper.mjs guard", () => {
  const hookPath = path.join(here, "..", "hooks", "riftspec-guard-pretool.json");
  assert.ok(fs.existsSync(hookPath), "hooks/riftspec-guard-pretool.json must exist");
  const parsed = JSON.parse(fs.readFileSync(hookPath, "utf8"));
  assert.equal(parsed.version, "v1");
  assert.ok(Array.isArray(parsed.hooks) && parsed.hooks.length === 1);
  assert.equal(parsed.hooks[0].trigger, "PreToolUse");
  assert.equal(
    parsed.hooks[0].action?.command,
    "node ~/.agents/skills/riftspec-lifecycle/scripts/hook-helper.mjs guard"
  );
});

test("guard blocks multiline sudo, secret-path shell commands, refspec force pushes, and direct protected-branch pushes", () => {
  const blockedCmds = [
    "echo hi\nsudo rm -rf /",
    "cat .env",
    "cat config/.env.production",
    "cat ~/.ssh/id_ed25519",
    "cat ~/.aws/config",
    "ls -la .aws/",
    "ls ~/.gnupg/",
    "openssl x509 -in certs/server.pem",
    "cat tls/private.key",
    "cat secrets/credentials.json",
    "git push origin +main",
    "git push origin +HEAD:main",
    "git push origin +feature/foo",
    "git push origin main",
    "git push origin master",
    "git push origin develop",
    "git push origin HEAD:main",
    "git push origin HEAD:refs/heads/develop",
  ];
  for (const command of blockedCmds) {
    const r = run("guard", JSON.stringify({ tool_name: "Bash", tool_input: { command } }), "/");
    assert.equal(r.code, 2, `expected exit 2 for command "${command}", got ${r.code} (err=${r.err})`);
    assert.match(r.err, /blocked/i, `expected BLOCKED reason for "${command}"`);
  }

  // Also works via `input.cmd` shape for secret-path shell command
  const altSecret = run("guard", JSON.stringify({ tool: "shell", input: { cmd: "cat .env" } }), "/");
  assert.equal(altSecret.code, 2);
  assert.match(altSecret.err, /blocked/i);

  const safeCmds = [
    "cat .env.example",
    "diff .env.sample .env.template",
    "git push origin feature/fix-main",
    "git push origin feature/develop-helper",
    "node skills/riftspec-lifecycle/scripts/push.mjs --integrate",
  ];
  for (const command of safeCmds) {
    const r = run("guard", JSON.stringify({ tool_name: "Bash", tool_input: { command } }), "/");
    assert.equal(r.code, 0, `expected exit 0 for safe command "${command}", got ${r.code} (err=${r.err})`);
  }
});

test("guard fails open (exit 0) on malformed or empty STDIN JSON", () => {
  for (const input of ["", "not json{", "null", "{}"]) {
    const r = run("guard", input, "/");
    assert.equal(r.code, 0, `expected exit 0 for stdin "${input}", got ${r.code} (err=${r.err})`);
  }
});
