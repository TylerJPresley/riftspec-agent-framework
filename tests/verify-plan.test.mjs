import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";

const tool = path.join(path.dirname(new URL(import.meta.url).pathname), "..", "skills", "riftspec-lifecycle", "scripts", "verify-plan.mjs");
const run = (content, extra = []) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "verify-plan-"));
  const f = path.join(dir, "criteria.txt");
  fs.writeFileSync(f, content);
  const r = spawnSync("node", [tool, f, "--log", path.join(dir, "out.log"), ...extra], { encoding: "utf8" });
  const log = fs.existsSync(path.join(dir, "out.log")) ? fs.readFileSync(path.join(dir, "out.log"), "utf8") : "";
  fs.rmSync(dir, { recursive: true, force: true });
  return { ...r, log };
};

test("all passing criteria exit 0 and summarise", () => {
  const r = run("# comment\nfirst :: true\nsecond :: echo ok\n");
  assert.equal(r.status, 0);
  assert.match(r.stdout, /2\/2 criteria pass/);
});

test("a failing criterion exits 1, names itself, and keeps full output in the log only", () => {
  const r = run("good :: true\nbad :: echo detail-line; echo last-line >&2; exit 3\n");
  assert.equal(r.status, 1);
  assert.match(r.stdout, /1\/2 criteria pass/);
  assert.match(r.stdout, /FAIL {2}bad {2}\[exit 3\] last-line/);
  assert.doesNotMatch(r.stdout, /detail-line/);
  assert.match(r.log, /detail-line/);
});

test("a timed-out criterion fails", () => {
  const r = run("slow :: sleep 5\n", ["--timeout", "1"]);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /\[exit timeout\]/);
});

test("a malformed line is a usage error", () => {
  assert.equal(run("no separator here\n").status, 2);
});

test("--check validates the file without running any command", () => {
  const r = run("a :: exit 1\nb :: exit 1\n", ["--check"]);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /ok: 2 criteria/);
  assert.equal(r.log, "");
});

test("--check rejects an empty file, a duplicate name, an empty command", () => {
  assert.equal(run("# only a comment\n", ["--check"]).status, 2);
  assert.equal(run("a :: true\na :: true\n", ["--check"]).status, 2);
  assert.equal(run("a ::  \n", ["--check"]).status, 2);
});

test("--check before the file name still finds the file", () => {
  const r = run("a :: true\n", ["--check"]);
  assert.equal(r.status, 0);
});

test("--require-review fails when sibling .review.md is missing or FAIL, and passes when PASS", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "verify-plan-rev-"));
  try {
    const crit = path.join(dir, "feat.criteria");
    const rev = path.join(dir, "feat.review.md");
    const logPath = path.join(dir, "out.log");
    fs.writeFileSync(crit, "unit :: true\n");

    // 1. Missing review file -> exit 1
    let r = spawnSync("node", [tool, crit, "--log", logPath, "--require-review"], { encoding: "utf8" });
    assert.equal(r.status, 1);
    assert.match(r.stdout, /FAIL {2}review-verdict {2}\[missing/);

    // 2. FAIL review file -> exit 1
    fs.writeFileSync(rev, "FAIL\n- P1 broken edge case\n");
    r = spawnSync("node", [tool, crit, "--log", logPath, "--require-review"], { encoding: "utf8" });
    assert.equal(r.status, 1);
    assert.match(r.stdout, /first line is "FAIL", expected "PASS"/);

    // 3. PASS review file -> exit 0
    fs.writeFileSync(rev, "PASS\n- All criteria and adversarial probes verified\n");
    r = spawnSync("node", [tool, crit, "--log", logPath, "--require-review"], { encoding: "utf8" });
    assert.equal(r.status, 0);
    assert.match(r.stdout, /PASS {2}review-verdict/);

    // 4. Failing criterion + PASS review file -> exit 1
    fs.writeFileSync(crit, "unit :: exit 2\n");
    r = spawnSync("node", [tool, crit, "--log", logPath, "--require-review"], { encoding: "utf8" });
    assert.equal(r.status, 1);
    assert.match(r.stdout, /FAIL {2}unit/);
    assert.match(r.stdout, /PASS {2}review-verdict/);

    // 5. --check --require-review validates both criteria syntax and review verdict
    r = spawnSync("node", [tool, crit, "--check", "--require-review"], { encoding: "utf8" });
    assert.equal(r.status, 0);
    fs.writeFileSync(rev, "FAIL\n");
    r = spawnSync("node", [tool, crit, "--check", "--require-review"], { encoding: "utf8" });
    assert.equal(r.status, 1);

    // 6. Bare plan slug resolves _internal/plans/<slug>.criteria
    const plansDir = path.join(dir, "_internal", "plans");
    fs.mkdirSync(plansDir, { recursive: true });
    fs.writeFileSync(path.join(plansDir, "my-slug.criteria"), "ok :: true\n");
    fs.writeFileSync(path.join(plansDir, "my-slug.review.md"), "PASS\n");
    r = spawnSync("node", [tool, "my-slug", "--log", logPath, "--require-review"], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 0);
    assert.match(r.stdout, /PASS {2}review-verdict/);

    // 7. 3-round review FAIL cap escalates CONFLICT
    const capCrit = path.join(dir, "cap.criteria");
    const capRev = path.join(dir, "cap.review.md");
    fs.writeFileSync(capCrit, "ok :: true\n");
    fs.writeFileSync(capRev, "FAIL\n- Round 1 finding\n");
    r = spawnSync("node", [tool, capCrit, "--log", logPath, "--require-review"], { encoding: "utf8" });
    assert.equal(r.status, 1);
    assert.match(r.stdout, /round 1\/3/);

    fs.writeFileSync(capRev, "FAIL\n- Round 2 finding\n");
    r = spawnSync("node", [tool, capCrit, "--log", logPath, "--require-review"], { encoding: "utf8" });
    assert.equal(r.status, 1);
    assert.match(r.stdout, /round 2\/3/);

    fs.writeFileSync(capRev, "FAIL\n- Round 3 finding\n");
    r = spawnSync("node", [tool, capCrit, "--log", logPath, "--require-review"], { encoding: "utf8" });
    assert.equal(r.status, 1);
    assert.match(r.stdout, /CONFLICT {2}review-verdict.*failed 3 review rounds \(max 3\) — HALT/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("--check rejects shell syntax errors and inline node -e syntax errors", () => {
  const badShell = run("broken_sh :: if [ -z \"foo\"; then echo ok\n", ["--check"]);
  assert.equal(badShell.status, 2);
  assert.match(badShell.stderr, /shell syntax error/);

  const badNodeEval = run('broken_js :: node -e \'const x = ["a"","b"];\'\n', ["--check"]);
  assert.equal(badNodeEval.status, 2);
  assert.match(badNodeEval.stderr, /node -e syntax error/);
});

test("enforces Branch: header in sibling plan .md during execution, skipped on --check and outside git", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "verify-plan-branch-"));
  try {
    const plansDir = path.join(dir, "_internal", "plans");
    fs.mkdirSync(plansDir, { recursive: true });
    const planMd = path.join(plansDir, "demo.md");
    const crit = path.join(plansDir, "demo.criteria");
    const logPath = path.join(dir, "out.log");
    fs.writeFileSync(planMd, "# demo: plan\n\nBranch: feature/demo\nChangelog: Added demo.\n");
    fs.writeFileSync(crit, "ok :: true\n");

    // Outside git: non-invasive, exits 0 without branch-sync failure
    let r = spawnSync("node", [tool, crit, "--log", logPath], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 0);

    // Initialize git repo on main (mismatch against Branch: feature/demo)
    spawnSync("git", ["init", "-b", "main"], { cwd: dir, encoding: "utf8" });

    // --check validates syntax before feature branch is cut -> exits 0
    r = spawnSync("node", [tool, crit, "--check"], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 0);

    // Executing on wrong branch (main) -> fails with branch-sync
    r = spawnSync("node", [tool, crit, "--log", logPath], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 1);
    assert.match(r.stdout, /FAIL {2}branch-sync {2}\[plan declares "feature\/demo", active git branch is "main"\]/);

    // Switch to declared branch -> passes with PASS branch-sync
    spawnSync("git", ["checkout", "-b", "feature/demo"], { cwd: dir, encoding: "utf8" });
    r = spawnSync("node", [tool, crit, "--log", logPath], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 0);
    assert.match(r.stdout, /PASS {2}branch-sync {2}\(feature\/demo\)/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
