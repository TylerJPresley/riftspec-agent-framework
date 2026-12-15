#!/usr/bin/env node
// Manage sibling git worktrees with shared _internal/ continuity and safe cleanup.
//   worktree.mjs create <slug> [--base <ref>] [--cwd DIR]
//   worktree.mjs clean <slug> [--delete-branch] [--cwd DIR]
//   worktree.mjs list [--cwd DIR]
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const SLUG_RE = /^[a-z0-9][a-z0-9._-]*$/i;

const usage = (msg) => {
  if (msg) console.error(msg);
  console.error(
    "usage:\n" +
      "  worktree.mjs create <slug> [--base <ref>] [--cwd DIR]\n" +
      "  worktree.mjs clean <slug> [--delete-branch] [--cwd DIR]\n" +
      "  worktree.mjs list [--cwd DIR]"
  );
  process.exit(2);
};

const fail = (msg) => {
  console.error(msg);
  process.exit(1);
};

const runGit = (cwd, args) =>
  spawnSync("git", ["-C", cwd, ...args], { encoding: "utf8" });

const validateSlug = (slug) => {
  if (!slug || !SLUG_RE.test(slug) || slug.includes("..") || slug.endsWith(".")) {
    usage(`invalid slug: ${slug ?? "(missing)"}`);
  }
};

const resolveRepo = (cwd) => {
  const absCwd = path.resolve(cwd);
  if (!fs.existsSync(absCwd)) fail(`directory not found: ${absCwd}`);
  const topRes = runGit(absCwd, ["rev-parse", "--show-toplevel"]);
  if (topRes.status !== 0) fail(`not inside a git repository: ${absCwd}`);
  const toplevel = topRes.stdout.trim();

  const commonRes = runGit(toplevel, ["rev-parse", "--git-common-dir"]);
  if (commonRes.status !== 0) fail(`unable to resolve git common dir: ${commonRes.stderr.trim()}`);
  const rawCommon = commonRes.stdout.trim();
  const commonDir = path.isAbsolute(rawCommon)
    ? path.normalize(rawCommon)
    : path.resolve(toplevel, rawCommon);
  const primaryRoot = path.basename(commonDir) === ".git" ? path.dirname(commonDir) : toplevel;
  return { toplevel, commonDir, primaryRoot };
};

const ensureInternalExcluded = (commonDir) => {
  const excludeFile = path.join(commonDir, "info", "exclude");
  fs.mkdirSync(path.dirname(excludeFile), { recursive: true });
  const body = fs.existsSync(excludeFile) ? fs.readFileSync(excludeFile, "utf8") : "";
  const lines = body.split("\n").map((l) => l.trim());
  if (!lines.includes("/_internal")) {
    const prefix = body.length === 0 ? "" : body.replace(/\n*$/, "\n");
    fs.writeFileSync(excludeFile, `${prefix}/_internal\n`, "utf8");
  }
};

const detectIsolationReminders = (primaryRoot) => {
  let entries = [];
  try {
    entries = fs.readdirSync(primaryRoot);
  } catch {
    return [];
  }
  const reminders = [];
  const envFiles = entries.filter(
    (name) =>
      name === ".env" ||
      name === ".env.local" ||
      (/^\.env\..+/.test(name) && !/\.(example|sample|template)$/i.test(name))
  );
  if (envFiles.length > 0) {
    reminders.push(
      `Reminder (${envFiles.sort().join(", ")}): git worktree does not copy untracked env files; copy or configure them for this worktree.`
    );
  }
  const composeFiles = entries.filter((name) => /^(docker-)?compose.*\.ya?ml$/i.test(name));
  if (composeFiles.length > 0) {
    reminders.push(
      `Reminder (${composeFiles.sort().join(", ")}): isolate container names, ports, and DB volumes across concurrent worktrees.`
    );
  }
  const depFiles = entries.filter((name) => name === "package.json" || name === "pyproject.toml");
  if (depFiles.length > 0) {
    reminders.push(
      `Reminder (${depFiles.sort().join(", ")}): install dependencies in this worktree and isolate local dev server ports.`
    );
  }
  return reminders;
};

const parseArgs = (argv) => {
  const cmd = argv[0];
  if (!cmd || !["create", "clean", "list"].includes(cmd)) {
    usage(cmd ? `unknown command: ${cmd}` : "missing command");
  }
  let slug = null;
  let base = null;
  let cwd = process.cwd();
  let deleteBranch = false;

  for (let i = 1; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--cwd") {
      if (i + 1 >= argv.length) usage("missing value for --cwd");
      cwd = argv[++i];
    } else if (arg === "--base") {
      if (cmd !== "create") usage("--base is only valid with create");
      if (i + 1 >= argv.length) usage("missing value for --base");
      base = argv[++i];
    } else if (arg === "--delete-branch") {
      if (cmd !== "clean") usage("--delete-branch is only valid with clean");
      deleteBranch = true;
    } else if (arg.startsWith("-")) {
      usage(`unknown option: ${arg}`);
    } else if (cmd !== "list" && slug === null) {
      slug = arg;
    } else {
      usage(`unexpected argument: ${arg}`);
    }
  }

  return { cmd, slug, base, cwd, deleteBranch };
};

const { cmd, slug, base, cwd, deleteBranch } = parseArgs(process.argv.slice(2));

if (cmd === "list") {
  const { primaryRoot } = resolveRepo(cwd);
  const r = runGit(primaryRoot, ["worktree", "list"]);
  if (r.status !== 0) fail(r.stderr.trim() || "git worktree list failed");
  process.stdout.write(r.stdout);
  process.exit(0);
}

validateSlug(slug);
const { toplevel, commonDir, primaryRoot } = resolveRepo(cwd);
const wtPath = path.resolve(primaryRoot, "..", `${path.basename(primaryRoot)}-wt-${slug}`);
const branch = `feature/${slug}`;

if (cmd === "create") {
  if (fs.existsSync(wtPath)) {
    fail(`worktree path already exists: ${wtPath}`);
  }
  const branchExists =
    runGit(primaryRoot, ["show-ref", "--verify", "--quiet", `refs/heads/${branch}`]).status === 0;

  let addRes;
  if (branchExists) {
    if (base) {
      fail(`branch ${branch} already exists; omit --base to attach or choose a different slug`);
    }
    addRes = runGit(toplevel, ["worktree", "add", wtPath, branch]);
  } else {
    const gitArgs = ["worktree", "add", "-b", branch, wtPath];
    if (base) gitArgs.push(base);
    addRes = runGit(toplevel, gitArgs);
  }
  if (addRes.status !== 0) {
    fail((addRes.stderr || addRes.stdout || "git worktree add failed").trim());
  }

  const primaryInternal = path.join(primaryRoot, "_internal");
  fs.mkdirSync(primaryInternal, { recursive: true });
  ensureInternalExcluded(commonDir);

  const wtInternal = path.join(wtPath, "_internal");
  let exists = false;
  try {
    fs.lstatSync(wtInternal);
    exists = true;
  } catch {
    exists = false;
  }
  if (!exists) {
    fs.symlinkSync(primaryInternal, wtInternal, "dir");
  }

  console.log(`Worktree: ${wtPath}`);
  console.log(`Branch: ${branch}`);
  console.log(`Shared _internal: ${wtInternal} -> ${primaryInternal}`);
  for (const reminder of detectIsolationReminders(primaryRoot)) {
    console.log(reminder);
  }
  process.exit(0);
}

if (cmd === "clean") {
  if (!fs.existsSync(wtPath)) {
    fail(`worktree not found: ${wtPath}`);
  }

  const wtInternal = path.join(wtPath, "_internal");
  let isInternalSymlink = false;
  try {
    isInternalSymlink = fs.lstatSync(wtInternal).isSymbolicLink();
  } catch {
    isInternalSymlink = false;
  }

  const stRes = runGit(wtPath, ["status", "--porcelain"]);
  if (stRes.status !== 0) {
    fail(`unable to inspect worktree status: ${(stRes.stderr || stRes.stdout).trim()}`);
  }
  const dirtyLines = stRes.stdout
    .split("\n")
    .filter((line) => line.length > 0)
    .filter((line) => !(isInternalSymlink && (line === "?? _internal" || line === "?? _internal/")));

  if (dirtyLines.length > 0) {
    fail(`refusing to remove dirty worktree ${wtPath} (uncommitted changes present)`);
  }

  // Safely unlink _internal ONLY when it is a symlink; primary _internal/ is never touched.
  if (isInternalSymlink) {
    fs.unlinkSync(wtInternal);
  }

  const rmRes = runGit(primaryRoot, ["worktree", "remove", wtPath]);
  if (rmRes.status !== 0) {
    fail((rmRes.stderr || rmRes.stdout || "git worktree remove failed").trim());
  }
  console.log(`Removed worktree: ${wtPath}`);

  if (deleteBranch) {
    const delRes = runGit(primaryRoot, ["branch", "-d", branch]);
    if (delRes.status === 0) {
      console.log(`Deleted branch: ${branch}`);
    } else {
      console.log(
        `Kept unmerged branch ${branch} (not force-deleting): ${(delRes.stderr || delRes.stdout).trim()}`
      );
    }
  }
  process.exit(0);
}
