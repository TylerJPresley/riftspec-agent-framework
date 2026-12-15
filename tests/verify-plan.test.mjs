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

test("enforces plan Scope: and seam Files: against git diff and rejects out-of-scope edits", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "verify-plan-scope-"));
  try {
    const git = (args) => spawnSync("git", args, { cwd: dir, encoding: "utf8" });
    git(["init", "-b", "main"]);
    git(["config", "user.email", "test@example.com"]);
    git(["config", "user.name", "Test"]);
    fs.mkdirSync(path.join(dir, "src"), { recursive: true });
    fs.writeFileSync(path.join(dir, "src", "app.mjs"), "export const v = 1;\n");
    fs.writeFileSync(path.join(dir, "README.md"), "# Demo\n");
    git(["add", "."]);
    git(["commit", "-m", "init"]);
    git(["checkout", "-b", "feature/scoped"]);

    const plansDir = path.join(dir, "_internal", "plans");
    fs.mkdirSync(plansDir, { recursive: true });
    const planMd = path.join(plansDir, "scoped.md");
    const crit = path.join(plansDir, "scoped.criteria");
    const logPath = path.join(dir, "out.log");
    fs.writeFileSync(
      planMd,
      [
        "# scoped: plan",
        "",
        "Branch: feature/scoped",
        "Scope: src/**",
        "Changelog: Added scoped feature.",
        "",
        "## 5. Seams",
        "- [ ] S1 Update app. Files: `src/app.mjs`. Depends on: none.",
      ].join("\n") + "\n"
    );
    fs.writeFileSync(crit, "ok :: true\n");

    // In-scope edit + CHANGELOG.md (allowed by default when Changelog != none) -> PASS
    fs.writeFileSync(path.join(dir, "src", "app.mjs"), "export const v = 2;\n");
    fs.writeFileSync(path.join(dir, "CHANGELOG.md"), "## Unreleased\n- Added scoped feature.\n");
    let r = spawnSync("node", [tool, crit, "--log", logPath], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /PASS {2}scope-sync/);

    // Out-of-scope edit to README.md -> FAIL scope-sync
    fs.writeFileSync(path.join(dir, "README.md"), "# Modified out of scope\n");
    r = spawnSync("node", [tool, crit, "--log", logPath], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /FAIL {2}scope-sync {2}\[out-of-scope file\(s\): README\.md\]/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("--require-review auto-enforces sibling .compliance.md when AGENTS.md declares Compliance: required", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "verify-plan-comp-"));
  try {
    const git = (args) => spawnSync("git", args, { cwd: dir, encoding: "utf8" });
    git(["init", "-b", "main"]);
    fs.writeFileSync(path.join(dir, "AGENTS.md"), "# Repo\n\n## Governing Policies\nCompliance: required\n");
    const plansDir = path.join(dir, "_internal", "plans");
    fs.mkdirSync(plansDir, { recursive: true });
    const crit = path.join(plansDir, "comp.criteria");
    const rev = path.join(plansDir, "comp.review.md");
    const comp = path.join(plansDir, "comp.compliance.md");
    const logPath = path.join(dir, "out.log");
    fs.writeFileSync(crit, "ok :: true\n");
    fs.writeFileSync(rev, "PASS\n");

    // Missing .compliance.md -> FAIL
    let r = spawnSync("node", [tool, crit, "--log", logPath, "--require-review"], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /FAIL {2}compliance-verdict {2}\[missing/);

    // FAIL .compliance.md -> FAIL
    fs.writeFileSync(comp, "FAIL\n- RFC-014 §3.1 violated\n");
    r = spawnSync("node", [tool, crit, "--log", logPath, "--require-review"], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /first line is "FAIL", expected "PASS"/);

    // PASS .compliance.md -> PASS
    fs.writeFileSync(comp, "PASS\n- RFC-014 verified\n");
    r = spawnSync("node", [tool, crit, "--log", logPath, "--require-review"], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /PASS {2}compliance-verdict/);

    // Backticked `required` + ESCALATE fails; standalone --require-compliance works without --require-review
    fs.writeFileSync(path.join(dir, "AGENTS.md"), "# Repo\n\nCompliance: `required`\n");
    fs.writeFileSync(comp, "ESCALATE\n- Unreachable MCP\n");
    r = spawnSync("node", [tool, crit, "--log", logPath, "--require-review"], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /first line is "ESCALATE", expected "PASS"/);

    fs.writeFileSync(path.join(dir, "AGENTS.md"), "# Repo\n");
    r = spawnSync("node", [tool, crit, "--log", logPath, "--require-compliance"], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /FAIL {2}compliance-verdict/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("seam Files: without Scope: header handles backticked paths with trailing periods and gitflow parent branches", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "verify-plan-gitflow-"));
  try {
    const git = (args) => spawnSync("git", args, { cwd: dir, encoding: "utf8" });
    git(["init", "-b", "main"]);
    git(["config", "user.email", "test@example.com"]);
    git(["config", "user.name", "Test"]);
    fs.mkdirSync(path.join(dir, "src"), { recursive: true });
    fs.writeFileSync(path.join(dir, "src", "base.mjs"), "export const a = 1;\n");
    git(["add", "."]);
    git(["commit", "-m", "init"]);

    // Prior unrelated feature committed on develop ahead of main
    git(["checkout", "-b", "develop"]);
    fs.writeFileSync(path.join(dir, "src", "prior.mjs"), "export const b = 2;\n");
    git(["add", "."]);
    git(["commit", "-m", "feat: prior work on develop"]);

    // Feature branch cut from develop, touching only src/next.mjs (no Scope: header, backticked seam Files:)
    git(["checkout", "-b", "feature/next"]);
    fs.writeFileSync(path.join(dir, "src", "next.mjs"), "export const c = 3;\n");
    git(["add", "."]);
    git(["commit", "-m", "feat: next feature"]);

    const plansDir = path.join(dir, "_internal", "plans");
    fs.mkdirSync(plansDir, { recursive: true });
    const planMd = path.join(plansDir, "next.md");
    const crit = path.join(plansDir, "next.criteria");
    const logPath = path.join(dir, "out.log");
    fs.writeFileSync(
      planMd,
      [
        "# next: plan",
        "",
        "Branch: feature/next",
        "Changelog: none — internal test",
        "",
        "## 5. Seams",
        "- [ ] S1 Add next module. Files: `src/next.mjs`. Depends on: none.",
      ].join("\n") + "\n"
    );
    fs.writeFileSync(crit, "ok :: true\n");

    const r = spawnSync("node", [tool, crit, "--log", logPath], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /PASS {2}scope-sync {2}\(1 changed file\(s\) within plan scope\)/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("emits non-blocking INFO blueprint-drift when source files change in a repo with docs/blueprints/ without touching blueprints", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "verify-plan-drift-"));
  try {
    const git = (args) => spawnSync("git", args, { cwd: dir, encoding: "utf8" });
    git(["init", "-b", "main"]);
    git(["config", "user.email", "test@example.com"]);
    git(["config", "user.name", "Test"]);
    fs.mkdirSync(path.join(dir, "docs", "blueprints"), { recursive: true });
    fs.mkdirSync(path.join(dir, "src"), { recursive: true });
    fs.writeFileSync(path.join(dir, "docs", "blueprints", "rsb-vision.md"), "# Demo\n");
    fs.writeFileSync(path.join(dir, "src", "app.mjs"), "export const a = 1;\n");
    git(["add", "."]);
    git(["commit", "-m", "init"]);
    git(["checkout", "-b", "feature/drift-check"]);

    const plansDir = path.join(dir, "_internal", "plans");
    fs.mkdirSync(plansDir, { recursive: true });
    const planMd = path.join(plansDir, "drift.md");
    const crit = path.join(plansDir, "drift.criteria");
    const logPath = path.join(dir, "out.log");
    fs.writeFileSync(planMd, "# drift: plan\n\nBranch: feature/drift-check\nScope: src/**, docs/blueprints/**\nChangelog: none — test\n");
    fs.writeFileSync(crit, "run :: node -e \"process.exit(0)\"\n");

    // Source file changed without blueprint edit -> exit 0 + INFO blueprint-drift
    fs.writeFileSync(path.join(dir, "src", "app.mjs"), "export const a = 2;\n");
    let r = spawnSync("node", [tool, crit, "--log", logPath], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /INFO {2}blueprint-drift/);

    // Blueprint updated too -> exit 0, no blueprint-drift nudge
    fs.writeFileSync(path.join(dir, "docs", "blueprints", "rsb-vision.md"), "# Demo\n\nUpdated.\n");
    r = spawnSync("node", [tool, crit, "--log", logPath], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.doesNotMatch(r.stdout, /INFO {2}blueprint-drift/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("--check emits advisory WARN criteria-strength when all criteria are static grep/existence checks, silent when behavioral command exists", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "verify-plan-strength-"));
  try {
    const weak = path.join(dir, "weak.criteria");
    fs.writeFileSync(weak, "exists :: test -f README.md\nmentions :: grep -q Riftspec README.md && wc -l README.md\n");
    const rWeak = spawnSync("node", [tool, weak, "--check"], { cwd: dir, encoding: "utf8" });
    assert.equal(rWeak.status, 0, rWeak.stdout + rWeak.stderr);
    assert.match(rWeak.stdout, /WARN {2}criteria-strength/);

    const strong = path.join(dir, "strong.criteria");
    fs.writeFileSync(strong, "exists :: test -f README.md\nunit :: node --test tests/demo.test.mjs\n");
    const rStrong = spawnSync("node", [tool, strong, "--check"], { cwd: dir, encoding: "utf8" });
    assert.equal(rStrong.status, 0, rStrong.stdout + rStrong.stderr);
    assert.doesNotMatch(rStrong.stdout, /WARN {2}criteria-strength/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("--require-review enforces Reviewed Commit SHA freshness and tracks identical FAIL rounds across commits", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "verify-plan-sha-"));
  try {
    const git = (args) => spawnSync("git", args, { cwd: dir, encoding: "utf8" });
    git(["init", "-b", "main"]);
    git(["config", "user.email", "test@example.com"]);
    git(["config", "user.name", "Test"]);
    fs.writeFileSync(path.join(dir, "app.mjs"), "export const v = 1;\n");
    git(["add", "app.mjs"]);
    git(["commit", "-m", "c1"]);
    const head1 = git(["rev-parse", "HEAD"]).stdout.trim();
    const head1Short = head1.slice(0, 7);

    const plansDir = path.join(dir, "_internal", "plans");
    fs.mkdirSync(plansDir, { recursive: true });
    const crit = path.join(plansDir, "sha.criteria");
    const rev = path.join(plansDir, "sha.review.md");
    const logPath = path.join(dir, "out.log");
    fs.writeFileSync(crit, "ok :: true\n");

    // Reviewed Commit matching HEAD -> PASS
    fs.writeFileSync(rev, `PASS\nReviewed Commit: ${head1Short}\n- Looks good\n`);
    let r = spawnSync("node", [tool, crit, "--log", logPath, "--require-review"], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /PASS {2}review-verdict/);

    // New commit after PASS -> STALE REVIEW
    fs.writeFileSync(path.join(dir, "app.mjs"), "export const v = 2;\n");
    git(["add", "app.mjs"]);
    git(["commit", "-m", "c2"]);
    r = spawnSync("node", [tool, crit, "--log", logPath, "--require-review"], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /STALE REVIEW/);

    // Identical FAIL text across 3 distinct commits still escalates to 3-round CONFLICT
    const capCrit = path.join(plansDir, "ident.criteria");
    const capRev = path.join(plansDir, "ident.review.md");
    fs.writeFileSync(capCrit, "ok :: true\n");
    fs.writeFileSync(capRev, "FAIL\n- Same bug still present\n");

    r = spawnSync("node", [tool, capCrit, "--log", logPath, "--require-review"], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 1);
    assert.match(r.stdout, /round 1\/3/);

    // Same commit + same text stays deduplicated at round 1/3
    r = spawnSync("node", [tool, capCrit, "--log", logPath, "--require-review"], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 1);
    assert.match(r.stdout, /round 1\/3/);

    // Commit 3 + identical FAIL text -> round 2/3
    fs.writeFileSync(path.join(dir, "app.mjs"), "export const v = 3;\n");
    git(["add", "app.mjs"]);
    git(["commit", "-m", "c3"]);
    r = spawnSync("node", [tool, capCrit, "--log", logPath, "--require-review"], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 1);
    assert.match(r.stdout, /round 2\/3/);

    // Commit 4 + identical FAIL text -> round 3/3 CONFLICT
    fs.writeFileSync(path.join(dir, "app.mjs"), "export const v = 4;\n");
    git(["add", "app.mjs"]);
    git(["commit", "-m", "c4"]);
    r = spawnSync("node", [tool, capCrit, "--log", logPath, "--require-review"], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 1);
    assert.match(r.stdout, /CONFLICT {2}review-verdict.*failed 3 review rounds \(max 3\) — HALT/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("security verdict gate blocks FAIL/ESCALATE under --require-review and enforces PASS under --require-security", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "verify-plan-sec-"));
  try {
    const crit = path.join(dir, "sec.criteria");
    const rev = path.join(dir, "sec.review.md");
    const sec = path.join(dir, "sec.security.md");
    const logPath = path.join(dir, "out.log");
    fs.writeFileSync(crit, "ok :: true\n");
    fs.writeFileSync(rev, "PASS\n");

    // Without .security.md: --require-review passes, --require-security fails
    let r = spawnSync("node", [tool, crit, "--log", logPath, "--require-review"], { encoding: "utf8" });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    r = spawnSync("node", [tool, crit, "--log", logPath, "--require-security"], { encoding: "utf8" });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /FAIL {2}security-verdict {2}\[missing/);

    // Existing .security.md with FAIL blocks --require-review even without --require-security
    fs.writeFileSync(sec, "FAIL\n- Hardcoded secret found\n");
    r = spawnSync("node", [tool, crit, "--log", logPath, "--require-review"], { encoding: "utf8" });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /FAIL {2}security-verdict.*first line is "FAIL"/);

    // Existing .security.md with ESCALATE blocks --require-review
    fs.writeFileSync(sec, "ESCALATE\n- Unresolved high finding\n");
    r = spawnSync("node", [tool, crit, "--log", logPath, "--require-review"], { encoding: "utf8" });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /FAIL {2}security-verdict.*first line is "ESCALATE"/);

    // PASS .security.md satisfies both --require-review and --require-security
    fs.writeFileSync(sec, "PASS\n- Clean audit\n");
    r = spawnSync("node", [tool, crit, "--log", logPath, "--require-review"], { encoding: "utf8" });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /PASS {2}security-verdict/);

    r = spawnSync("node", [tool, crit, "--log", logPath, "--require-security"], { encoding: "utf8" });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /PASS {2}security-verdict/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("--seam filters criteria by seam ID while still enforcing Branch and Scope checks", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "verify-plan-seam-"));
  try {
    const git = (args) => spawnSync("git", args, { cwd: dir, encoding: "utf8" });
    git(["init", "-b", "main"]);
    git(["config", "user.email", "test@example.com"]);
    git(["config", "user.name", "Test"]);
    fs.writeFileSync(path.join(dir, "a.txt"), "1\n");
    git(["add", "a.txt"]);
    git(["commit", "-m", "init"]);
    git(["checkout", "-b", "feature/seams"]);

    const plansDir = path.join(dir, "_internal", "plans");
    fs.mkdirSync(plansDir, { recursive: true });
    const planMd = path.join(plansDir, "seams.md");
    const crit = path.join(plansDir, "seams.criteria");
    const logPath = path.join(dir, "out.log");
    fs.writeFileSync(planMd, "# seams\n\nBranch: feature/seams\nScope: a.txt\nChangelog: none — test\n");
    fs.writeFileSync(
      crit,
      [
        "S1: alpha :: true",
        "check [s1] beta :: true",
        "S10: tenth :: exit 1",
        "S2: gamma :: exit 1",
      ].join("\n") + "\n"
    );

    // --seam S1 runs only S1 criteria and passes
    let r = spawnSync("node", [tool, crit, "--seam", "S1", "--log", logPath], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /2\/2 criteria pass/);
    assert.match(r.stdout, /PASS {2}branch-sync/);
    assert.match(r.stdout, /PASS {2}scope-sync/);

    // --seam with zero matches exits 2
    r = spawnSync("node", [tool, crit, "--seam", "S99", "--log", logPath], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 2, r.stdout + r.stderr);

    // Scope check is still enforced under --seam
    fs.writeFileSync(path.join(dir, "outside.txt"), "nope\n");
    r = spawnSync("node", [tool, crit, "--seam", "S1", "--log", logPath], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /FAIL {2}scope-sync/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("blueprint-drift respects custom Riftspec Blueprints Directory in AGENTS.md", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "verify-plan-custom-bp-"));
  try {
    const git = (args) => spawnSync("git", args, { cwd: dir, encoding: "utf8" });
    git(["init", "-b", "main"]);
    git(["config", "user.email", "test@example.com"]);
    git(["config", "user.name", "Test"]);
    fs.mkdirSync(path.join(dir, "specs", "bp"), { recursive: true });
    fs.mkdirSync(path.join(dir, "src"), { recursive: true });
    fs.writeFileSync(path.join(dir, "AGENTS.md"), "# Repo\n\nRiftspec Blueprints Directory: specs/bp\n");
    fs.writeFileSync(path.join(dir, "specs", "bp", "vision.md"), "# Vision\n");
    fs.writeFileSync(path.join(dir, "src", "app.mjs"), "export const a = 1;\n");
    git(["add", "."]);
    git(["commit", "-m", "init"]);
    git(["checkout", "-b", "feature/bp-custom"]);

    const plansDir = path.join(dir, "_internal", "plans");
    fs.mkdirSync(plansDir, { recursive: true });
    const planMd = path.join(plansDir, "custom.md");
    const crit = path.join(plansDir, "custom.criteria");
    const logPath = path.join(dir, "out.log");
    fs.writeFileSync(planMd, "# custom\n\nBranch: feature/bp-custom\nScope: src/**, specs/bp/**\nChangelog: none — test\n");
    fs.writeFileSync(crit, "ok :: true\n");

    // Source changed without custom blueprint dir edit -> INFO blueprint-drift
    fs.writeFileSync(path.join(dir, "src", "app.mjs"), "export const a = 2;\n");
    let r = spawnSync("node", [tool, crit, "--log", logPath], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /INFO {2}blueprint-drift/);

    // Custom blueprint updated too -> no blueprint-drift
    fs.writeFileSync(path.join(dir, "specs", "bp", "vision.md"), "# Vision\n\nUpdated.\n");
    r = spawnSync("node", [tool, crit, "--log", logPath], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.doesNotMatch(r.stdout, /INFO {2}blueprint-drift/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("--check catches double-quoted node -e syntax errors and warns on missing/placeholder Branch/Scope headers", () => {
  const badDouble = run('broken_dq :: node -e "const x = ;"\n', ["--check"]);
  assert.equal(badDouble.status, 2);
  assert.match(badDouble.stderr, /node -e syntax error/);

  const goodDouble = run('good_dq :: node -e "const x = 1; console.log(\\"ok\\")"\n', ["--check"]);
  assert.equal(goodDouble.status, 0, goodDouble.stdout + goodDouble.stderr);

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "verify-plan-hdrs-"));
  try {
    const crit = path.join(dir, "hdr.criteria");
    const plan = path.join(dir, "hdr.md");
    fs.writeFileSync(crit, "unit :: node -e \"process.exit(0)\"\n");

    // Missing Branch and Scope -> WARN plan-headers, exit 0
    fs.writeFileSync(plan, "# hdr: plan\n\n## 1. Goal\n");
    let r = spawnSync("node", [tool, crit, "--check"], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /WARN {2}plan-headers.*missing Branch:.*missing Scope:/);

    // Placeholder text -> WARN plan-headers, exit 0
    fs.writeFileSync(plan, "# hdr: plan\n\nBranch: feature/<slug>\nScope: <paths>\n");
    r = spawnSync("node", [tool, crit, "--check"], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /WARN {2}plan-headers.*placeholder Branch:.*placeholder Scope:/);

    // Concrete Branch and Scope -> no WARN plan-headers
    fs.writeFileSync(plan, "# hdr: plan\n\nBranch: feature/hdr\nScope: src/**\n");
    r = spawnSync("node", [tool, crit, "--check"], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.doesNotMatch(r.stdout, /WARN {2}plan-headers/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("--require-review accepts backticked Reviewed Commit SHA with trailing note", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "verify-plan-bt-sha-"));
  try {
    const git = (args) => spawnSync("git", args, { cwd: dir, encoding: "utf8" });
    git(["init", "-b", "main"]);
    git(["config", "user.email", "test@example.com"]);
    git(["config", "user.name", "Test"]);
    fs.writeFileSync(path.join(dir, "app.mjs"), "export const v = 1;\n");
    git(["add", "app.mjs"]);
    git(["commit", "-m", "init"]);
    const headShort = git(["rev-parse", "HEAD"]).stdout.trim().slice(0, 7);

    const plansDir = path.join(dir, "_internal", "plans");
    fs.mkdirSync(plansDir, { recursive: true });
    const crit = path.join(plansDir, "bt.criteria");
    const rev = path.join(plansDir, "bt.review.md");
    const logPath = path.join(dir, "out.log");
    fs.writeFileSync(crit, "ok :: true\n");
    fs.writeFileSync(rev, `PASS\nReviewed Commit: \`${headShort}\` (feat: trailing note)\n- Verified\n`);

    const r = spawnSync("node", [tool, crit, "--log", logPath, "--require-review"], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /PASS {2}review-verdict/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("--require-review with sibling plan in git requires Reviewed Commit SHA and Evidence Quality / NOT VERIFIED disclosure", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "verify-plan-strict-rev-"));
  try {
    const git = (args) => spawnSync("git", args, { cwd: dir, encoding: "utf8" });
    git(["init", "-b", "main"]);
    git(["config", "user.email", "test@example.com"]);
    git(["config", "user.name", "Test"]);
    fs.mkdirSync(path.join(dir, "src"), { recursive: true });
    fs.writeFileSync(path.join(dir, "src", "app.mjs"), "export const v = 1;\n");
    git(["add", "."]);
    git(["commit", "-m", "init"]);
    git(["checkout", "-b", "feature/strict-rev"]);
    fs.writeFileSync(path.join(dir, "src", "app.mjs"), "export const v = 2;\n");
    git(["add", "."]);
    git(["commit", "-m", "feat: update"]);
    const headShort = git(["rev-parse", "HEAD"]).stdout.trim().slice(0, 7);

    const plansDir = path.join(dir, "_internal", "plans");
    fs.mkdirSync(plansDir, { recursive: true });
    const planMd = path.join(plansDir, "strict.md");
    const crit = path.join(plansDir, "strict.criteria");
    const rev = path.join(plansDir, "strict.review.md");
    const logPath = path.join(dir, "out.log");
    fs.writeFileSync(
      planMd,
      "# strict: plan\n\nBranch: feature/strict-rev\nScope: src/**\nChangelog: none — test\n\n## 6. Existing tests changed\nNone.\n"
    );
    fs.writeFileSync(crit, "ok :: true\n");

    // 1. Missing Reviewed Commit -> FAIL
    fs.writeFileSync(rev, "PASS\nEvidence Quality: all assertions run live.\n");
    let r = spawnSync("node", [tool, crit, "--log", logPath, "--require-review"], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /FAIL {2}review-verdict {2}\[missing Reviewed Commit: <sha>\]/);

    // 2. Has Reviewed Commit but missing Evidence Quality / NOT VERIFIED -> FAIL
    fs.writeFileSync(rev, `PASS\nReviewed Commit: ${headShort}\n- Looks fine\n`);
    r = spawnSync("node", [tool, crit, "--log", logPath, "--require-review"], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /FAIL {2}review-verdict.*Evidence Quality|NOT VERIFIED/i);

    // 3. Has Reviewed Commit + Evidence Quality but missing NOT VERIFIED -> FAIL
    fs.writeFileSync(rev, `PASS\nReviewed Commit: ${headShort}\n### Evidence Quality\n- Unit tests executed live.\n`);
    r = spawnSync("node", [tool, crit, "--log", logPath, "--require-review"], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /FAIL {2}review-verdict.*Evidence Quality|NOT VERIFIED/i);

    // 4. Has Reviewed Commit + NOT VERIFIED but missing Evidence Quality -> FAIL
    fs.writeFileSync(rev, `PASS\nReviewed Commit: ${headShort}\nNOT VERIFIED: live network integration.\n`);
    r = spawnSync("node", [tool, crit, "--log", logPath, "--require-review"], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /FAIL {2}review-verdict.*Evidence Quality|NOT VERIFIED/i);

    // 5. Has Reviewed Commit + BOTH Evidence Quality and NOT VERIFIED -> PASS
    fs.writeFileSync(
      rev,
      `PASS\nReviewed Commit: ${headShort}\n### Evidence Quality\n- Unit tests executed live.\nNOT VERIFIED: live network integration.\n`
    );
    r = spawnSync("node", [tool, crit, "--log", logPath, "--require-review"], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /PASS {2}review-verdict/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("--require-review auto-runs test-diff against sibling plan in git and blocks UNNAMED or WEAKENED tests", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "verify-plan-tdiff-"));
  try {
    const git = (args) => spawnSync("git", args, { cwd: dir, encoding: "utf8" });
    git(["init", "-b", "main"]);
    git(["config", "user.email", "test@example.com"]);
    git(["config", "user.name", "Test"]);
    fs.mkdirSync(path.join(dir, "tests"), { recursive: true });
    fs.writeFileSync(path.join(dir, "tests", "app.test.mjs"), 'test("a", () => {\n  assert.equal(1, 1);\n  assert.equal(2, 2);\n});\n');
    git(["add", "."]);
    git(["commit", "-m", "init"]);
    git(["checkout", "-b", "feature/tdiff"]);

    // Modify existing test file (adding assertion, not yet named in plan)
    fs.writeFileSync(
      path.join(dir, "tests", "app.test.mjs"),
      'test("a", () => {\n  assert.equal(1, 1);\n  assert.equal(2, 2);\n  assert.equal(3, 3);\n});\n'
    );
    git(["add", "."]);
    git(["commit", "-m", "test: expand test"]);
    const headShort = git(["rev-parse", "HEAD"]).stdout.trim().slice(0, 7);

    const plansDir = path.join(dir, "_internal", "plans");
    fs.mkdirSync(plansDir, { recursive: true });
    const planMd = path.join(plansDir, "tdiff.md");
    const crit = path.join(plansDir, "tdiff.criteria");
    const rev = path.join(plansDir, "tdiff.review.md");
    const logPath = path.join(dir, "out.log");
    fs.writeFileSync(crit, "ok :: true\n");
    fs.writeFileSync(rev, `PASS\nReviewed Commit: ${headShort}\n### Evidence Quality\n- Verified live.\nNOT VERIFIED: none.\n`);

    // 1. Existing test modified but NOT listed in plan -> FAIL test-diff (UNNAMED)
    fs.writeFileSync(
      planMd,
      "# tdiff: plan\n\nBranch: feature/tdiff\nScope: tests/**\nChangelog: none — test\n\n## 6. Existing tests changed\n"
    );
    let r = spawnSync("node", [tool, crit, "--log", logPath, "--require-review"], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /FAIL {2}test-diff {2}\[.*UNNAMED tests\/app\.test\.mjs/);

    // 2. Named in plan with reason -> PASS test-diff
    fs.writeFileSync(
      planMd,
      "# tdiff: plan\n\nBranch: feature/tdiff\nScope: tests/**\nChangelog: none — test\n\n## 6. Existing tests changed\n- tests/app.test.mjs :: added assertion for new edge case\n"
    );
    r = spawnSync("node", [tool, crit, "--log", logPath, "--require-review"], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /PASS {2}test-diff/);

    // 3. Unlisted weakened test -> FAIL test-diff (WEAKENED)
    fs.writeFileSync(path.join(dir, "tests", "app.test.mjs"), 'test("a", () => {\n  assert.equal(1, 1);\n});\n');
    fs.writeFileSync(
      planMd,
      "# tdiff: plan\n\nBranch: feature/tdiff\nScope: tests/**\nChangelog: none — test\n\n## 6. Existing tests changed\n"
    );
    r = spawnSync("node", [tool, crit, "--log", logPath, "--require-review"], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /FAIL {2}test-diff {2}\[.*WEAKENED tests\/app\.test\.mjs/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("execution fails when sibling plan in git has raw <placeholder> in Branch: or Scope:", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "verify-plan-ph-"));
  try {
    const git = (args) => spawnSync("git", args, { cwd: dir, encoding: "utf8" });
    git(["init", "-b", "main"]);
    git(["config", "user.email", "test@example.com"]);
    git(["config", "user.name", "Test"]);
    fs.writeFileSync(path.join(dir, "a.txt"), "1\n");
    git(["add", "."]);
    git(["commit", "-m", "init"]);
    git(["checkout", "-b", "feature/ph"]);

    const plansDir = path.join(dir, "_internal", "plans");
    fs.mkdirSync(plansDir, { recursive: true });
    const planMd = path.join(plansDir, "ph.md");
    const crit = path.join(plansDir, "ph.criteria");
    const logPath = path.join(dir, "out.log");
    fs.writeFileSync(crit, "ok :: true\n");

    // Placeholder Branch: <slug> -> FAIL execution
    fs.writeFileSync(planMd, "# ph: plan\n\nBranch: <slug>\nScope: a.txt\n");
    let r = spawnSync("node", [tool, crit, "--log", logPath], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /FAIL {2}branch-sync.*placeholder Branch:/);

    // Placeholder Scope: <comma-separated paths> -> FAIL execution
    fs.writeFileSync(planMd, "# ph: plan\n\nBranch: feature/ph\nScope: <comma-separated paths>\n");
    r = spawnSync("node", [tool, crit, "--log", logPath], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /FAIL {2}scope-sync.*placeholder Scope:/);

    // Concrete values -> PASS execution
    fs.writeFileSync(planMd, "# ph: plan\n\nBranch: feature/ph\nScope: a.txt\n");
    r = spawnSync("node", [tool, crit, "--log", logPath], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 0, r.stdout + r.stderr);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("--require-review in git fails when sibling plan omits Branch: or Scope: (without seam Files:)", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "verify-plan-req-hdrs-"));
  try {
    const git = (args) => spawnSync("git", args, { cwd: dir, encoding: "utf8" });
    git(["init", "-b", "main"]);
    git(["config", "user.email", "test@example.com"]);
    git(["config", "user.name", "Test"]);
    fs.mkdirSync(path.join(dir, "src"), { recursive: true });
    fs.writeFileSync(path.join(dir, "src", "app.mjs"), "export const v = 1;\n");
    git(["add", "."]);
    git(["commit", "-m", "init"]);
    git(["checkout", "-b", "feature/req-hdrs"]);
    fs.writeFileSync(path.join(dir, "src", "app.mjs"), "export const v = 2;\n");
    git(["add", "."]);
    git(["commit", "-m", "feat: update"]);
    const headShort = git(["rev-parse", "HEAD"]).stdout.trim().slice(0, 7);

    const plansDir = path.join(dir, "_internal", "plans");
    fs.mkdirSync(plansDir, { recursive: true });
    const planMd = path.join(plansDir, "req.md");
    const crit = path.join(plansDir, "req.criteria");
    const rev = path.join(plansDir, "req.review.md");
    const logPath = path.join(dir, "out.log");
    fs.writeFileSync(crit, "ok :: true\n");
    fs.writeFileSync(
      rev,
      `PASS\nReviewed Commit: ${headShort}\n### Evidence Quality\n- Verified live.\nNOT VERIFIED: none.\n`
    );

    // 1. Missing Branch: header -> FAIL branch-sync under --require-review
    fs.writeFileSync(planMd, "# req: plan\n\nScope: src/**\nChangelog: none — test\n");
    let r = spawnSync("node", [tool, crit, "--log", logPath, "--require-review"], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /FAIL {2}branch-sync.*missing Branch:/i);

    // 2. Missing Scope: header AND no seam Files: -> FAIL scope-sync under --require-review
    fs.writeFileSync(planMd, "# req: plan\n\nBranch: feature/req-hdrs\nChangelog: none — test\n");
    r = spawnSync("node", [tool, crit, "--log", logPath, "--require-review"], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /FAIL {2}scope-sync.*missing Scope:/i);

    // 3. Branch: + per-seam Files: (without top-level Scope:) -> PASS
    fs.writeFileSync(
      planMd,
      "# req: plan\n\nBranch: feature/req-hdrs\nChangelog: none — test\n\n## 5. Seams\n- [ ] S1 Update app. Files: `src/app.mjs`. Depends on: none.\n"
    );
    r = spawnSync("node", [tool, crit, "--log", logPath, "--require-review"], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /PASS {2}branch-sync/);
    assert.match(r.stdout, /PASS {2}scope-sync/);
    assert.match(r.stdout, /PASS {2}review-verdict/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("resolves active git worktree root without dereferencing _internal symlink", () => {
  const worktreeTool = path.join(
    path.dirname(new URL(import.meta.url).pathname),
    "..",
    "skills",
    "riftspec-lifecycle",
    "scripts",
    "worktree.mjs"
  );
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "verify-plan-wt-"));
  const wtDir = path.resolve(dir, "..", `${path.basename(dir)}-wt-wt-check`);
  try {
    const gitIn = (cwd, args) => spawnSync("git", args, { cwd, encoding: "utf8" });
    gitIn(dir, ["init", "-b", "main"]);
    gitIn(dir, ["config", "user.email", "test@example.com"]);
    gitIn(dir, ["config", "user.name", "Test"]);
    fs.mkdirSync(path.join(dir, "src"), { recursive: true });
    fs.mkdirSync(path.join(dir, "tests"), { recursive: true });
    fs.writeFileSync(path.join(dir, "src", "app.mjs"), "export const v = 1;\n");
    fs.writeFileSync(
      path.join(dir, "tests", "app.test.mjs"),
      'test("a", () => {\n  assert.equal(1, 1);\n  assert.equal(2, 2);\n});\n'
    );
    fs.writeFileSync(path.join(dir, "README.md"), "# Demo\n");
    gitIn(dir, ["add", "."]);
    gitIn(dir, ["commit", "-m", "init"]);

    const wtCreate = spawnSync("node", [worktreeTool, "create", "wt-check", "--cwd", dir], { encoding: "utf8" });
    assert.equal(wtCreate.status, 0, wtCreate.stdout + wtCreate.stderr);
    assert.ok(fs.lstatSync(path.join(wtDir, "_internal")).isSymbolicLink());

    const plansDir = path.join(wtDir, "_internal", "plans");
    fs.mkdirSync(plansDir, { recursive: true });
    const planRel = path.join("_internal", "plans", "wt-check.md");
    const critRel = path.join("_internal", "plans", "wt-check.criteria");
    const revAbs = path.join(plansDir, "wt-check.review.md");
    fs.writeFileSync(
      path.join(wtDir, planRel),
      [
        "# wt-check: plan",
        "",
        "Branch: feature/wt-check",
        "Scope: src/**",
        "Changelog: none — test",
        "",
        "## 6. Existing tests changed",
        "None.",
      ].join("\n") + "\n"
    );
    fs.writeFileSync(path.join(wtDir, critRel), "ok :: true\n");

    // 1. Out-of-scope edit + weakened existing test committed in worktree -> must NOT fail-open to main
    fs.writeFileSync(path.join(wtDir, "README.md"), "# Out of scope edit\n");
    fs.writeFileSync(path.join(wtDir, "tests", "app.test.mjs"), 'test("a", () => {\n  assert.equal(1, 1);\n});\n');
    gitIn(wtDir, ["add", "."]);
    gitIn(wtDir, ["commit", "-m", "flawed commit"]);
    const sha1Short = gitIn(wtDir, ["rev-parse", "HEAD"]).stdout.trim().slice(0, 7);
    fs.writeFileSync(
      revAbs,
      `PASS\nReviewed Commit: ${sha1Short}\n### Evidence Quality\n- Verified live.\nNOT VERIFIED: none.\n`
    );

    let r = spawnSync("node", [tool, critRel, "--require-review"], { cwd: wtDir, encoding: "utf8" });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /PASS {2}branch-sync {2}\(feature\/wt-check\)/);
    assert.match(r.stdout, /FAIL {2}scope-sync {2}\[out-of-scope file\(s\): README\.md, tests\/app\.test\.mjs\]/);
    assert.match(r.stdout, /PASS {2}review-verdict/);
    assert.match(r.stdout, /FAIL {2}test-diff {2}\[.*UNNAMED tests\/app\.test\.mjs.*WEAKENED tests\/app\.test\.mjs/);

    // 2. Clean in-scope commit in worktree -> stale review first, then full PASS after review update
    fs.writeFileSync(path.join(wtDir, "README.md"), "# Demo\n");
    fs.writeFileSync(
      path.join(wtDir, "tests", "app.test.mjs"),
      'test("a", () => {\n  assert.equal(1, 1);\n  assert.equal(2, 2);\n});\n'
    );
    fs.writeFileSync(path.join(wtDir, "src", "app.mjs"), "export const v = 2;\n");
    gitIn(wtDir, ["add", "."]);
    gitIn(wtDir, ["commit", "-m", "clean in-scope commit"]);
    const sha2Short = gitIn(wtDir, ["rev-parse", "HEAD"]).stdout.trim().slice(0, 7);

    r = spawnSync("node", [tool, critRel, "--require-review"], { cwd: wtDir, encoding: "utf8" });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /FAIL {2}review-verdict {2}\[STALE REVIEW/);

    fs.writeFileSync(
      revAbs,
      `PASS\nReviewed Commit: ${sha2Short}\n### Evidence Quality\n- Verified live.\nNOT VERIFIED: none.\n`
    );
    r = spawnSync("node", [tool, critRel, "--require-review"], { cwd: wtDir, encoding: "utf8" });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /PASS {2}branch-sync {2}\(feature\/wt-check\)/);
    assert.match(r.stdout, /PASS {2}scope-sync {2}\(1 changed file\(s\) within plan scope\)/);
    assert.match(r.stdout, /PASS {2}review-verdict/);
    assert.match(r.stdout, /PASS {2}test-diff/);

    // 3. Dereferenced primary-repo criteria path passed from inside worktree also resolves active worktree
    const primaryCritAbs = path.join(dir, "_internal", "plans", "wt-check.criteria");
    r = spawnSync("node", [tool, primaryCritAbs, "--require-review"], { cwd: wtDir, encoding: "utf8" });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /PASS {2}branch-sync {2}\(feature\/wt-check\)/);
    assert.match(r.stdout, /PASS {2}scope-sync {2}\(1 changed file\(s\) within plan scope\)/);
    assert.match(r.stdout, /PASS {2}review-verdict/);
    assert.match(r.stdout, /PASS {2}test-diff/);
  } finally {
    if (fs.existsSync(wtDir)) {
      spawnSync("node", [worktreeTool, "clean", "wt-check", "--delete-branch", "--cwd", dir], { encoding: "utf8" });
    }
    fs.rmSync(wtDir, { recursive: true, force: true });
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
