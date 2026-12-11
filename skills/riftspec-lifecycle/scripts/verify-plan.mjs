#!/usr/bin/env node
// Run a plan's acceptance criteria and print a short summary. Full output goes to a log.
// usage: node ~/.agents/skills/riftspec-lifecycle/scripts/verify-plan.mjs <criteria-file> [--timeout SECONDS] [--log FILE] [--check] [--require-review] [--require-compliance]
// --check only validates the file (parses, no duplicate names, no empty commands, at least one criterion) and runs nothing; exit 2 if invalid.
// --require-review additionally verifies that the sibling <slug>.review.md file exists and starts with "PASS".
// criteria file: one criterion per line, `name :: shell command`; `#` starts a comment.
// A criterion passes when its command exits 0. Exit code: 0 all pass, 1 any fail, 2 usage error.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import vm from "node:vm";
import { spawnSync } from "node:child_process";

const MAX_REVIEW_ROUNDS = 3;

const argv = process.argv.slice(2);
const opt = (name, dflt) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : dflt; };
const VALUE_FLAGS = new Set(["--timeout", "--log"]);
const rawArg = argv.find((a, i) => !a.startsWith("--") && !(i > 0 && VALUE_FLAGS.has(argv[i - 1])));
const file = rawArg && !fs.existsSync(rawArg) && fs.existsSync(path.join("_internal", "plans", `${rawArg}.criteria`))
  ? path.join("_internal", "plans", `${rawArg}.criteria`)
  : rawArg;
const checkOnly = argv.includes("--check");
const requireReview = argv.includes("--require-review");
const requireCompliance = argv.includes("--require-compliance");
if (!file || !fs.existsSync(file)) { console.error("usage: verify-plan.mjs <criteria-file|plan-slug> [--timeout SECONDS] [--log FILE] [--check] [--require-review] [--require-compliance]"); process.exit(2); }
const timeoutMs = (Number(opt("--timeout", 600)) || 600) * 1000;
const logFile = opt("--log", path.join("_internal", "scratch", `verify-${path.basename(file)}.log`));

function validateCommandSyntax(cmd, lineNo) {
  const sh = spawnSync("bash", ["-n", "-c", cmd], { encoding: "utf8" });
  if (sh.status !== 0) {
    console.error(`${file}:${lineNo}: shell syntax error: ${(sh.stderr || "").trim()}`);
    process.exit(2);
  }
  const nodeEvalRe = /\bnode\s+-e\s+'([^']+)'/g;
  let m;
  while ((m = nodeEvalRe.exec(cmd)) !== null) {
    try {
      new vm.Script(m[1]);
    } catch (err) {
      console.error(`${file}:${lineNo}: node -e syntax error: ${err.message}`);
      process.exit(2);
    }
  }
}

function checkReviewVerdict() {
  const reviewFile = file.replace(/(\.criteria|\.txt)$/, "") + ".review.md";
  const roundsFile = file.replace(/(\.criteria|\.txt)$/, "") + ".review.rounds.json";
  if (!fs.existsSync(reviewFile)) {
    console.log(`FAIL  review-verdict  [missing ${reviewFile} — spawn riftspec-reviewer in fresh context]`);
    return false;
  }
  const raw = fs.readFileSync(reviewFile, "utf8");
  const firstLine = (raw.split(/\r?\n/).find((l) => l.trim().length > 0) || "").trim();
  if (firstLine === "PASS") {
    if (!checkOnly && fs.existsSync(roundsFile)) {
      try { fs.rmSync(roundsFile, { force: true }); } catch {}
    }
    console.log(`PASS  review-verdict  (${reviewFile})`);
    return true;
  }

  // Track distinct FAIL verdicts across rounds + support explicit "Round: N" header
  const explicitRoundMatch = raw.match(/^Round:\s*(\d+)/im);
  const explicitRound = explicitRoundMatch ? Number(explicitRoundMatch[1]) : 0;
  let history = [];
  if (fs.existsSync(roundsFile)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(roundsFile, "utf8"));
      if (Array.isArray(parsed.failHashes)) history = parsed.failHashes;
    } catch {}
  }
  const hash = crypto.createHash("sha256").update(raw.trim()).digest("hex");
  if (!checkOnly && !history.includes(hash)) {
    history.push(hash);
    try {
      fs.writeFileSync(roundsFile, JSON.stringify({ failHashes: history }, null, 2) + "\n", "utf8");
    } catch {}
  }
  const roundCount = Math.max(explicitRound, history.length || 1);
  if (roundCount >= MAX_REVIEW_ROUNDS) {
    console.log(`CONFLICT  review-verdict  [${reviewFile} failed ${roundCount} review rounds (max ${MAX_REVIEW_ROUNDS}) — HALT build/review loop and escalate CONFLICT to Owner]`);
    return false;
  }
  console.log(`FAIL  review-verdict  [${reviewFile} first line is "${firstLine}", expected "PASS" (round ${roundCount}/${MAX_REVIEW_ROUNDS})]`);
  return false;
}

function checkBranchSync() {
  const planFile = file.replace(/(\.criteria|\.txt)$/, "") + ".md";
  if (!fs.existsSync(planFile)) return true;
  const raw = fs.readFileSync(planFile, "utf8");
  const match = raw.match(/^Branch:\s*(\S+)/m);
  if (!match || match[1].startsWith("<")) return true;
  const declared = match[1].trim();
  const planDir = path.dirname(path.resolve(planFile));
  const inside = spawnSync("git", ["-C", planDir, "rev-parse", "--is-inside-work-tree"], { encoding: "utf8" });
  if (inside.status !== 0 || (inside.stdout || "").trim() !== "true") return true;
  const head = spawnSync("git", ["-C", planDir, "symbolic-ref", "--quiet", "--short", "HEAD"], { encoding: "utf8" });
  const active = head.status === 0 ? (head.stdout || "").trim() : "";
  if (active !== declared) {
    console.log(`FAIL  branch-sync  [plan declares "${declared}", active git branch is "${active || "(detached)"}"]`);
    return false;
  }
  console.log(`PASS  branch-sync  (${declared})`);
  return true;
}

function globToRegex(pattern) {
  const clean = pattern.replace(/\\/g, "/").replace(/^\.\//, "");
  let re = clean.replace(/[.+^${}()|[\]\\]/g, "\\$&");
  re = re
    .replace(/\/\*\*\//g, "/__GLOBSTAR__/")
    .replace(/^\*\*\//g, "__GLOBSTAR_LEAD__")
    .replace(/\/\*\*$/g, "__GLOBSTAR_TRAIL__")
    .replace(/\*\*/g, "__GLOBSTAR_ANY__")
    .replace(/\*/g, "[^/]*")
    .replace(/\?/g, "[^/]")
    .replace(/__GLOBSTAR_LEAD__/g, "(?:.*/)?")
    .replace(/__GLOBSTAR_TRAIL__/g, "(?:/.*)?")
    .replace(/\/__GLOBSTAR__\//g, "(?:/|/.+/)")
    .replace(/__GLOBSTAR_ANY__/g, ".*");
  return new RegExp(`^${re}$`);
}

function findRepoRoot(startDir) {
  const top = spawnSync("git", ["-C", startDir, "rev-parse", "--show-toplevel"], { encoding: "utf8" });
  return top.status === 0 ? (top.stdout || "").trim() : null;
}

function collectChangedFiles(repoRoot) {
  const changed = new Set();
  const absLog = path.resolve(logFile);
  const relLog = path.relative(repoRoot, absLog).replace(/\\/g, "/");
  const addLines = (out) => {
    for (const line of (out || "").split(/\r?\n/)) {
      const p = line.trim().replace(/\\/g, "/");
      if (p && !p.startsWith("_internal/") && p !== relLog) changed.add(p);
    }
  };

  const headRef = spawnSync("git", ["-C", repoRoot, "symbolic-ref", "--quiet", "--short", "HEAD"], { encoding: "utf8" });
  const activeBranch = headRef.status === 0 ? (headRef.stdout || "").trim() : "";
  const hasHead = spawnSync("git", ["-C", repoRoot, "rev-parse", "--verify", "HEAD"], { encoding: "utf8" }).status === 0;
  if (hasHead) {
    const devRefs = spawnSync("git", ["-C", repoRoot, "for-each-ref", "--format=%(refname:short)", "refs/heads/dev/"], { encoding: "utf8" });
    const devBranches = devRefs.status === 0 ? (devRefs.stdout || "").split(/\r?\n/).map((s) => s.trim()).filter(Boolean) : [];
    const candidates = [...new Set([...devBranches, "develop", "main", "master"])].filter((b) => b !== activeBranch);
    let bestBase = null;
    let bestDist = Infinity;
    for (const base of candidates) {
      if (spawnSync("git", ["-C", repoRoot, "rev-parse", "--verify", base], { encoding: "utf8" }).status !== 0) continue;
      const mb = spawnSync("git", ["-C", repoRoot, "merge-base", "HEAD", base], { encoding: "utf8" });
      if (mb.status !== 0 || !(mb.stdout || "").trim()) continue;
      const mbHash = mb.stdout.trim();
      const cnt = spawnSync("git", ["-C", repoRoot, "rev-list", "--count", `${mbHash}..HEAD`], { encoding: "utf8" });
      const dist = cnt.status === 0 ? Number((cnt.stdout || "").trim()) : Infinity;
      if (Number.isFinite(dist) && dist < bestDist) {
        bestDist = dist;
        bestBase = mbHash;
      }
    }
    if (bestBase) {
      addLines(spawnSync("git", ["-C", repoRoot, "diff", "--name-only", `${bestBase}..HEAD`], { encoding: "utf8" }).stdout);
    }
  }
  addLines(spawnSync("git", ["-C", repoRoot, "diff", "--name-only"], { encoding: "utf8" }).stdout);
  addLines(spawnSync("git", ["-C", repoRoot, "diff", "--cached", "--name-only"], { encoding: "utf8" }).stdout);
  addLines(spawnSync("git", ["-C", repoRoot, "ls-files", "--others", "--exclude-standard"], { encoding: "utf8" }).stdout);
  return changed;
}

function checkScopeSync() {
  const planFile = file.replace(/(\.criteria|\.txt)$/, "") + ".md";
  if (!fs.existsSync(planFile)) return true;
  const raw = fs.readFileSync(planFile, "utf8");
  const patterns = new Set();
  const addToken = (tok) => {
    const cleaned = tok.trim().replace(/[.;]+$/, "").replace(/^`|`$/g, "").trim();
    if (!cleaned || cleaned.startsWith("<") || /^none$/i.test(cleaned)) return;
    patterns.add(cleaned);
  };
  const scopeMatch = raw.match(/^Scope:\s*(.+)$/m);
  if (scopeMatch) {
    for (const part of scopeMatch[1].split(",")) addToken(part);
  }
  const filesRe = /\bFiles:\s*(.+?)(?:\s+Depends on:|$)/gm;
  let fm;
  while ((fm = filesRe.exec(raw)) !== null) {
    for (const part of fm[1].split(",")) addToken(part);
  }
  if (patterns.size === 0) return true;

  const changelogMatch = raw.match(/^Changelog:\s*(.+)$/m);
  if (!changelogMatch || !/^none\b/i.test(changelogMatch[1].trim())) {
    patterns.add("CHANGELOG.md");
  }

  const planDir = path.dirname(path.resolve(planFile));
  const repoRoot = findRepoRoot(planDir);
  if (!repoRoot) return true;

  const changed = collectChangedFiles(repoRoot);
  const matchers = [...patterns].map(globToRegex);
  const outOfScope = [...changed].filter((f) => !matchers.some((rx) => rx.test(f))).sort();
  if (outOfScope.length > 0) {
    console.log(`FAIL  scope-sync  [out-of-scope file(s): ${outOfScope.join(", ")}]`);
    return false;
  }
  console.log(`PASS  scope-sync  (${changed.size} changed file(s) within plan scope)`);
  return true;
}

function repoHasBlueprints(repoRoot) {
  const bpDir = path.join(repoRoot, "docs", "blueprints");
  if (fs.existsSync(bpDir) && fs.statSync(bpDir).isDirectory()) {
    try {
      if (fs.readdirSync(bpDir).some((n) => n.endsWith(".md"))) return true;
    } catch {}
  }
  try {
    return fs.readdirSync(repoRoot).some((n) => /^rsb-.+\.md$/i.test(n));
  } catch {
    return false;
  }
}

function checkBlueprintDrift() {
  const planDir = path.dirname(path.resolve(file));
  const repoRoot = findRepoRoot(planDir);
  if (!repoRoot || !repoHasBlueprints(repoRoot)) return;
  const changed = collectChangedFiles(repoRoot);
  if (changed.size === 0) return;

  const isBlueprint = (f) => /(^|\/)rsb-[^/]+\.md$/i.test(f) || /^docs\/blueprints\/.+\.md$/i.test(f) || /blueprint[^/]*\.md$/i.test(f);
  if ([...changed].some(isBlueprint)) return;

  const isNonSource = (f) =>
    /\.md$/i.test(f) ||
    /(^|\/)(?:tests?|__tests__)\//i.test(f) ||
    /\.(?:test|spec)\.[^/]+$/i.test(f) ||
    /^\.git/.test(f) ||
    /^\.riftspec-/.test(f);
  const srcChanged = [...changed].filter((f) => !isNonSource(f));
  if (srcChanged.length > 0) {
    console.log(`INFO  blueprint-drift  [${srcChanged.length} source file(s) changed without updating blueprints — confirm blueprint accuracy before close-out]`);
  }
}

const STATIC_CMDS = new Set([
  "grep", "egrep", "fgrep", "rg", "test", "[", "[[", "ls", "cat", "head", "tail",
  "wc", "echo", "printf", "true", "false", "pwd", "stat", "find", "awk", "sed", "diff", "cmp", "jq",
]);

function splitShellSegments(cmd) {
  const segs = [];
  let cur = "";
  let quote = null;
  for (let i = 0; i < cmd.length; i++) {
    const ch = cmd[i];
    if (quote) {
      cur += ch;
      if (ch === "\\" && quote === '"' && i + 1 < cmd.length) { cur += cmd[++i]; continue; }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"') { quote = ch; cur += ch; continue; }
    if (ch === "\\" && i + 1 < cmd.length) { cur += ch + cmd[++i]; continue; }
    if ((ch === "&" && cmd[i + 1] === "&") || (ch === "|" && cmd[i + 1] === "|")) {
      segs.push(cur); cur = ""; i++; continue;
    }
    if (ch === ";" || ch === "|") { segs.push(cur); cur = ""; continue; }
    cur += ch;
  }
  if (cur.trim()) segs.push(cur);
  return segs;
}

function isStaticCriterion(cmd) {
  const segs = splitShellSegments(cmd).map((s) => s.trim()).filter(Boolean);
  if (segs.length === 0) return false;
  for (const seg of segs) {
    let s = seg.replace(/^[(!\s]+/, "");
    while (/^[A-Za-z_][A-Za-z0-9_]*=(?:'[^']*'|"[^"]*"|\S*)\s+/.test(s)) {
      s = s.replace(/^[A-Za-z_][A-Za-z0-9_]*=(?:'[^']*'|"[^"]*"|\S*)\s+/, "");
    }
    const m = s.match(/^([^\s"'`]+|'[^']+'|"[^"]+")/);
    if (!m) return false;
    const base = path.basename(m[1].replace(/^['"]|['"]$/g, ""));
    if (!STATIC_CMDS.has(base)) return false;
  }
  return true;
}

function checkCriteriaStrength(list) {
  if (list.length > 0 && list.every((c) => isStaticCriterion(c.cmd))) {
    console.log(`WARN  criteria-strength  [all ${list.length} criteria are static existence/grep checks with no behavioral execution or test command]`);
  }
}

function repoRequiresCompliance() {
  if (requireCompliance) return true;
  if (!requireReview) return false;
  const planDir = path.dirname(path.resolve(file));
  const repoRoot = findRepoRoot(planDir) || process.cwd();
  const agentsMd = path.join(repoRoot, "AGENTS.md");
  if (!fs.existsSync(agentsMd)) return false;
  return /^Compliance:\s*`?required`?\b/im.test(fs.readFileSync(agentsMd, "utf8"));
}

function checkComplianceVerdict() {
  if (!repoRequiresCompliance()) return true;
  const compFile = file.replace(/(\.criteria|\.txt)$/, "") + ".compliance.md";
  if (!fs.existsSync(compFile)) {
    console.log(`FAIL  compliance-verdict  [missing ${compFile} — spawn riftspec-compliance-reviewer in fresh context]`);
    return false;
  }
  const raw = fs.readFileSync(compFile, "utf8");
  const firstLine = (raw.split(/\r?\n/).find((l) => l.trim().length > 0) || "").trim();
  if (firstLine !== "PASS") {
    console.log(`FAIL  compliance-verdict  [${compFile} first line is "${firstLine}", expected "PASS"]`);
    return false;
  }
  console.log(`PASS  compliance-verdict  (${compFile})`);
  return true;
}

const criteria = [];
for (const [i, raw] of fs.readFileSync(file, "utf8").split("\n").entries()) {
  const line = raw.trim();
  if (!line || line.startsWith("#")) continue;
  const at = line.indexOf(" :: ");
  if (at < 0) { console.error(`${file}:${i + 1}: expected "name :: command"`); process.exit(2); }
  const c = { name: line.slice(0, at).trim(), cmd: line.slice(at + 4).trim() };
  if (!c.name || !c.cmd) { console.error(`${file}:${i + 1}: empty name or command`); process.exit(2); }
  if (criteria.some((x) => x.name === c.name)) { console.error(`${file}:${i + 1}: duplicate criterion name "${c.name}"`); process.exit(2); }
  validateCommandSyntax(c.cmd, i + 1);
  criteria.push(c);
}
if (!criteria.length) { console.error("no criteria found"); process.exit(2); }
if (checkOnly) {
  console.log(`ok: ${criteria.length} criteria in ${file}`);
  checkCriteriaStrength(criteria);
  const reviewPass = !requireReview || checkReviewVerdict();
  const compliancePass = checkComplianceVerdict();
  if (!reviewPass || !compliancePass) process.exit(1);
  process.exit(0);
}

fs.mkdirSync(path.dirname(logFile), { recursive: true });
const log = [];
const results = criteria.map((c) => {
  const t0 = Date.now();
  const r = spawnSync("bash", ["-c", c.cmd], { encoding: "utf8", timeout: timeoutMs, maxBuffer: 64 * 1024 * 1024 });
  const timedOut = r.error?.code === "ETIMEDOUT";
  const ok = r.status === 0 && !r.error;
  const secs = ((Date.now() - t0) / 1000).toFixed(1);
  const lastLine = ((r.stdout ?? "") + (r.stderr ?? "")).trim().split("\n").filter(Boolean).pop() ?? "";
  log.push(`=== ${c.name} [${ok ? "PASS" : "FAIL"}] ${secs}s\n$ ${c.cmd}\n${r.stdout ?? ""}${r.stderr ?? ""}${timedOut ? "TIMED OUT\n" : ""}`);
  return { ...c, ok, timedOut, secs, status: r.status, lastLine };
});
fs.writeFileSync(logFile, log.join("\n"));

const failed = results.filter((r) => !r.ok);
console.log(`verify-plan: ${results.length - failed.length}/${results.length} criteria pass  (log: ${logFile})`);
for (const r of results.slice(0, 20)) console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name}${r.ok ? "" : `  [exit ${r.timedOut ? "timeout" : r.status}] ${r.lastLine.slice(0, 100)}`}`);
if (results.length > 20) console.log(`... ${results.length - 20} more in the log`);

const branchOk = checkBranchSync();
const scopeOk = checkScopeSync();
checkBlueprintDrift();
const reviewOk = !requireReview || checkReviewVerdict();
const complianceOk = checkComplianceVerdict();

process.exit(failed.length || !branchOk || !scopeOk || !reviewOk || !complianceOk ? 1 : 0);
