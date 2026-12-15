import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";

const tool = path.join(
  path.dirname(new URL(import.meta.url).pathname),
  "..",
  "skills",
  "riftspec-lifecycle",
  "scripts",
  "worktree.mjs"
);

const run = (cwd, ...args) =>
  spawnSync(process.execPath, [tool, ...args], { encoding: "utf8", cwd });

const git = (cwd, ...args) => {
  const r = spawnSync("git", ["-C", cwd, ...args], { encoding: "utf8" });
  if (r.status !== 0) {
    throw new Error(`git ${args.join(" ")} failed: ${r.stderr || r.stdout}`);
  }
  return r.stdout.trim();
};

const makeRepo = (name = "demo") => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "worktree-"));
  const repo = path.join(base, name);
  fs.mkdirSync(repo, { recursive: true });
  git(repo, "init");
  git(repo, "config", "user.email", "test@example.com");
  git(repo, "config", "user.name", "Test User");
  fs.writeFileSync(path.join(repo, "README.md"), "# demo\n");
  git(repo, "add", "README.md");
  git(repo, "commit", "-m", "initial commit");
  const cleanup = () => fs.rmSync(base, { recursive: true, force: true });
  return { base, repo, cleanup };
};

test("create builds sibling worktree on feature/<slug>, symlinks _internal, and prints isolation reminders", () => {
  const { base, repo, cleanup } = makeRepo("demo");
  try {
    const planFile = path.join(repo, "_internal", "plans", "demo.md");
    fs.mkdirSync(path.dirname(planFile), { recursive: true });
    fs.writeFileSync(planFile, "# Demo Plan\nShared state.\n");

    // Add runtime-isolation hazard files
    fs.writeFileSync(path.join(repo, ".env"), "PORT=3000\n");
    fs.writeFileSync(path.join(repo, "docker-compose.yml"), "services: {}\n");
    fs.writeFileSync(path.join(repo, "package.json"), '{"name":"demo"}\n');

    const r = run(repo, "create", "auth-flow", "--cwd", repo);
    assert.equal(r.status, 0, `expected exit 0, got ${r.status}: ${r.stderr}`);

    const wtPath = path.join(base, "demo-wt-auth-flow");
    assert.ok(fs.existsSync(wtPath), "sibling worktree directory should exist");
    assert.equal(git(wtPath, "branch", "--show-current"), "feature/auth-flow");

    const wtInternal = path.join(wtPath, "_internal");
    assert.ok(fs.lstatSync(wtInternal).isSymbolicLink(), "_internal in worktree should be a symlink");
    assert.equal(
      fs.readFileSync(path.join(wtInternal, "plans", "demo.md"), "utf8"),
      "# Demo Plan\nShared state.\n"
    );

    // Writing through worktree _internal is immediately visible in primary _internal
    fs.writeFileSync(path.join(wtInternal, "plans", "from-wt.md"), "from worktree\n");
    assert.equal(
      fs.readFileSync(path.join(repo, "_internal", "plans", "from-wt.md"), "utf8"),
      "from worktree\n"
    );

    // Output mentions path, branch, and runtime isolation reminders
    assert.match(r.stdout, /demo-wt-auth-flow/);
    assert.match(r.stdout, /feature\/auth-flow/);
    assert.match(r.stdout, /\.env/);
    assert.match(r.stdout, /compose/i);
    assert.match(r.stdout, /package\.json/);
  } finally {
    cleanup();
  }
});

test("create supports --base and resolves primary _internal when run from a linked worktree", () => {
  const { base, repo, cleanup } = makeRepo("app");
  try {
    const firstSha = git(repo, "rev-parse", "HEAD");
    fs.writeFileSync(path.join(repo, "second.txt"), "v2\n");
    git(repo, "add", "second.txt");
    git(repo, "commit", "-m", "second commit");

    const r1 = run(repo, "create", "wt1", "--cwd", repo);
    assert.equal(r1.status, 0, r1.stderr);
    const wt1 = path.join(base, "app-wt-wt1");

    // Invoke create from INSIDE wt1 with --base HEAD~1
    const r2 = run(wt1, "create", "wt2", "--base", firstSha, "--cwd", wt1);
    assert.equal(r2.status, 0, r2.stderr);

    const wt2 = path.join(base, "app-wt-wt2");
    assert.ok(fs.existsSync(wt2), "wt2 should be sibling of primary repo, not wt1");
    assert.equal(git(wt2, "rev-parse", "HEAD"), firstSha);
    assert.equal(git(wt2, "branch", "--show-current"), "feature/wt2");

    const wt2Internal = path.join(wt2, "_internal");
    assert.ok(fs.lstatSync(wt2Internal).isSymbolicLink());
    assert.equal(fs.realpathSync(wt2Internal), fs.realpathSync(path.join(repo, "_internal")));
  } finally {
    cleanup();
  }
});

test("list outputs both primary and sibling worktree, and clean removes worktree leaving primary _internal intact", () => {
  const { base, repo, cleanup } = makeRepo("demo");
  try {
    const planFile = path.join(repo, "_internal", "plans", "demo.md");
    fs.mkdirSync(path.dirname(planFile), { recursive: true });
    fs.writeFileSync(planFile, "# Keep Me\n");

    const cr = run(repo, "create", "clean-me", "--cwd", repo);
    assert.equal(cr.status, 0, cr.stderr);
    const wtPath = path.join(base, "demo-wt-clean-me");

    const lr = run(repo, "list", "--cwd", repo);
    assert.equal(lr.status, 0, lr.stderr);
    assert.match(lr.stdout, /demo\b/);
    assert.match(lr.stdout, /demo-wt-clean-me/);

    const cl = run(repo, "clean", "clean-me", "--delete-branch", "--cwd", repo);
    assert.equal(cl.status, 0, cl.stderr);
    assert.ok(!fs.existsSync(wtPath), "sibling worktree should be removed");
    assert.equal(
      fs.readFileSync(planFile, "utf8"),
      "# Keep Me\n",
      "primary _internal/plans/demo.md must remain 100% intact"
    );

    const branches = git(repo, "branch", "--list", "feature/clean-me");
    assert.equal(branches, "", "merged feature branch should be deleted with --delete-branch");
  } finally {
    cleanup();
  }
});

test("clean refuses to destroy a dirty worktree (exit 1) and preserves _internal symlink", () => {
  const { base, repo, cleanup } = makeRepo("demo");
  try {
    const cr = run(repo, "create", "dirty-wt", "--cwd", repo);
    assert.equal(cr.status, 0, cr.stderr);
    const wtPath = path.join(base, "demo-wt-dirty-wt");

    fs.writeFileSync(path.join(wtPath, "README.md"), "# uncommitted change\n");

    const cl = run(repo, "clean", "dirty-wt", "--cwd", repo);
    assert.equal(cl.status, 1, "dirty worktree clean must exit 1");
    assert.ok(fs.existsSync(wtPath), "dirty worktree must not be deleted");
    assert.ok(
      fs.lstatSync(path.join(wtPath, "_internal")).isSymbolicLink(),
      "_internal symlink must remain intact when clean refuses"
    );
  } finally {
    cleanup();
  }
});

test("clean --delete-branch keeps unmerged branch safely without force destruction", () => {
  const { base, repo, cleanup } = makeRepo("demo");
  try {
    const cr = run(repo, "create", "unmerged", "--cwd", repo);
    assert.equal(cr.status, 0, cr.stderr);
    const wtPath = path.join(base, "demo-wt-unmerged");

    fs.writeFileSync(path.join(wtPath, "new-feature.txt"), "work\n");
    git(wtPath, "add", "new-feature.txt");
    git(wtPath, "commit", "-m", "unmerged feature commit");

    const cl = run(repo, "clean", "unmerged", "--delete-branch", "--cwd", repo);
    assert.equal(cl.status, 0, cl.stderr);
    assert.ok(!fs.existsSync(wtPath), "clean worktree should be removed");

    const branches = git(repo, "branch", "--list", "feature/unmerged");
    assert.match(branches, /feature\/unmerged/, "unmerged branch must NOT be force-deleted");
    assert.match(cl.stdout + cl.stderr, /unmerged|not fully merged|kept/i);
  } finally {
    cleanup();
  }
});

test("create and clean reject invalid slugs and missing arguments with exit 2", () => {
  const { repo, cleanup } = makeRepo("demo");
  try {
    const badCalls = [
      [],
      ["bogus"],
      ["create"],
      ["create", "../escape"],
      ["create", "foo/bar"],
      ["create", ".leading-dot"],
      ["create", "a..b"],
      ["clean"],
      ["clean", "../escape"],
    ];
    for (const args of badCalls) {
      const r = run(repo, ...args, "--cwd", repo);
      assert.equal(r.status, 2, `expected exit 2 for [${args.join(" ")}], got ${r.status}`);
      assert.ok(r.stderr.trim().length > 0, `expected stderr message for [${args.join(" ")}]`);
    }
  } finally {
    cleanup();
  }
});

test("create attaches cleanly when feature/<slug> exists unattached, and exits 1 if already checked out", () => {
  const { base, repo, cleanup } = makeRepo("demo");
  try {
    git(repo, "branch", "feature/existing");

    const r1 = run(repo, "create", "existing", "--cwd", repo);
    assert.equal(r1.status, 0, r1.stderr);
    assert.ok(fs.existsSync(path.join(base, "demo-wt-existing")));

    // Attempting to create the same worktree/branch again fails with exit 1
    const r2 = run(repo, "create", "existing", "--cwd", repo);
    assert.equal(r2.status, 1, "re-creating already-checked-out worktree should exit 1");
  } finally {
    cleanup();
  }
});
