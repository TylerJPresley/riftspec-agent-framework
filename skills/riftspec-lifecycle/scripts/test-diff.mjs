#!/usr/bin/env node
// List the existing tests a change touched, so a reviewer compares them with the plan.
// usage: node test-diff.mjs [--base REF] [--head REF] [--plan FILE] [--cwd DIR]
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";

const USAGE = "usage: node test-diff.mjs [--base REF] [--head REF] [--plan FILE] [--cwd DIR]";
const TOUCHED = "MDR";
const BASE_BRANCHES = new Set(["main", "master", "develop"]);

function die(code, msg) {
  if (msg) process.stderr.write(msg + "\n");
  process.exit(code);
}

let explicitBase;
let HEAD;
let PLAN;
let CWD = process.cwd();
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  const flag = argv[i];
  if (flag === "--base" || flag === "--head" || flag === "--plan" || flag === "--cwd") {
    if (i + 1 >= argv.length) die(2, `test-diff: missing value for ${flag}\n${USAGE}`);
    const val = argv[++i];
    if (flag === "--base") explicitBase = val;
    else if (flag === "--head") HEAD = val;
    else if (flag === "--plan") PLAN = val;
    else if (flag === "--cwd") CWD = val;
  } else {
    die(2, `test-diff: unknown argument ${flag}\n${USAGE}`);
  }
}

const IS_TEST = (p) =>
  /(^|\/)(tests?|__tests__)\//.test(p) ||
  /\.(test|spec)\.[cm]?[jt]sx?$/.test(p) ||
  /_test\.(go|py|rs)$/.test(p) ||
  /(^|\/)test_[^/]*\.py$/.test(p) ||
  /Test\.(java|kt)$/.test(p) ||
  /_spec\.rb$/.test(p) ||
  /Tests\.cs$/.test(p);

const SKIP_PATTERNS = [
  ["it.skip", /(?:^|[^\w"'`])it\.skip\s*\(/g],
  ["test.skip", /(?:^|[^\w"'`])test\.skip\s*\(/g],
  ["describe.skip", /(?:^|[^\w"'`])describe\.skip\s*\(/g],
  ["xit(", /(?:^|[^\w"'`])xit\s*\(/g],
  ["xdescribe(", /(?:^|[^\w"'`])xdescribe\s*\(/g],
  ["{ skip: true }", /(?:^|[^\\])\{\s*skip\s*:\s*true\b/g],
  ["@pytest.mark.skip", /@pytest\.mark\.skip\b/g],
  ["#[ignore]", /#\[ignore\b/g],
];
const COMMENT_LINE_RE = /^\s*(?:\/\/|#(?!\[)|\/\*|\*)/;
const QUOTED_LITERAL_RE = /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`/g;
const ASSERT_RE =
  /\b(?:assert\.|Assert\.\w+\s*\(|self\.assert\w*\s*\(|assert(?:Equals|True|False|Throws|NotNull|Null|That|Same|ArrayEquals)\s*\(|assert_\w+\s*\(|assert\s*\(|expect\s*\(|assert_eq!|t\.Error|t\.Fatal)|(?:^\s*|[;:]\s*)assert\s+|\.should\b/g;

function git(args) {
  return execFileSync("git", args, { cwd: CWD, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
}

function tryGit(args) {
  const r = spawnSync("git", args, { cwd: CWD, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  return { ok: r.status === 0, out: (r.stdout || "").trim() };
}

try {
  git(["rev-parse", "--is-inside-work-tree"]);
} catch {
  die(2, "test-diff: not inside a git repository");
}

function detectBase() {
  const headRef = tryGit(["symbolic-ref", "--quiet", "--short", "HEAD"]);
  const activeBranch = headRef.ok ? headRef.out : "";
  if (!activeBranch || BASE_BRANCHES.has(activeBranch)) return "HEAD";
  if (!tryGit(["rev-parse", "--verify", "HEAD"]).ok) return "HEAD";
  const devRefs = tryGit(["for-each-ref", "--format=%(refname:short)", "refs/heads/dev/"]);
  const devBranches = devRefs.ok ? devRefs.out.split(/\r?\n/).map((s) => s.trim()).filter(Boolean) : [];
  const candidates = [...new Set([...devBranches, "develop", "main", "master"])].filter((b) => b !== activeBranch);
  let bestBase = null;
  let bestDist = Infinity;
  for (const cand of candidates) {
    if (!tryGit(["rev-parse", "--verify", `refs/heads/${cand}`]).ok) continue;
    const mb = tryGit(["merge-base", "HEAD", cand]);
    if (!mb.ok || !mb.out) continue;
    const cnt = tryGit(["rev-list", "--count", `${mb.out}..HEAD`]);
    const dist = cnt.ok ? Number(cnt.out) : Infinity;
    if (Number.isFinite(dist) && dist < bestDist) {
      bestDist = dist;
      bestBase = mb.out;
    }
  }
  return bestBase || "HEAD";
}

// --name-status -z: records are NUL-separated; a record is one token (status[+score])
// then one path, or for R/C two paths (old, new).
function parseNameStatus(raw) {
  const t = raw.split("\0").filter((x) => x.length);
  const rows = [];
  for (let i = 0; i < t.length; i++) {
    const code = t[i][0];
    if (code === "R" || code === "C") {
      rows.push({ code, old: t[++i], path: t[++i] });
    } else {
      rows.push({ code, path: t[++i] });
    }
  }
  return rows;
}

// --numstat -z: "<added>\t<deleted>\t" then NUL path, or for renames
// "<added>\t<deleted>\t" NUL old NUL new. Binary counts are "-".
function parseNumstat(raw) {
  const t = raw.split("\0");
  const map = new Map();
  let i = 0;
  while (i < t.length) {
    const head = t[i++];
    if (!head) break;
    const m = head.match(/^(-|\d+)\t(-|\d+)\t(.*)$/s);
    if (!m) continue;
    const add = m[1] === "-" ? 0 : Number(m[1]);
    const del = m[2] === "-" ? 0 : Number(m[2]);
    let p = m[3];
    if (p === "") { const _old = t[i++]; p = t[i++]; }
    map.set(p, { add, del });
  }
  return map;
}

function countMatches(text, re) {
  const m = text.match(re);
  return m ? m.length : 0;
}

const BASE = explicitBase ?? detectBase();
const range = HEAD ? [`${BASE}..${HEAD}`] : [BASE];

function inspectWeakening(filePath, oldPath) {
  let diff = "";
  try {
    diff = git(["diff", "-U0", "-M", ...range, "--", ...(oldPath ? [oldPath, filePath] : [filePath])]);
  } catch {
    return null;
  }
  let addedAsserts = 0;
  let deletedAsserts = 0;
  const skipDelta = new Map();
  for (const line of diff.split(/\r?\n/)) {
    if (line.startsWith("+") && !line.startsWith("+++")) {
      const content = line.slice(1);
      if (COMMENT_LINE_RE.test(content)) continue;
      const code = content.replace(QUOTED_LITERAL_RE, '""');
      addedAsserts += countMatches(code, ASSERT_RE);
      for (const [label, re] of SKIP_PATTERNS) {
        const n = countMatches(code, re);
        if (n) skipDelta.set(label, (skipDelta.get(label) || 0) + n);
      }
    } else if (line.startsWith("-") && !line.startsWith("---")) {
      const content = line.slice(1);
      if (COMMENT_LINE_RE.test(content)) continue;
      const code = content.replace(QUOTED_LITERAL_RE, '""');
      deletedAsserts += countMatches(code, ASSERT_RE);
      for (const [label, re] of SKIP_PATTERNS) {
        const n = countMatches(code, re);
        if (n) skipDelta.set(label, (skipDelta.get(label) || 0) - n);
      }
    }
  }
  const reasons = [];
  const addedSkips = [...skipDelta.entries()].filter(([, d]) => d > 0).map(([label]) => label);
  if (addedSkips.length) reasons.push(`added skip marker (${addedSkips.join(", ")})`);
  if (deletedAsserts > addedAsserts) reasons.push(`net deleted assertions (-${deletedAsserts} +${addedAsserts})`);
  return reasons.length ? reasons.join("; ") : null;
}

let status, numstat;
try {
  status = parseNameStatus(git(["diff", "-z", "-M", "--name-status", ...range]));
  numstat = parseNumstat(git(["diff", "-z", "-M", "--numstat", ...range]));
} catch (e) {
  die(2, "test-diff: " + (e.message || "git diff failed"));
}

const lines = [];
const touched = []; // paths of M/D/R existing tests
const weakened = []; // { path, reason } for modified tests with added skips or net-deleted assertions
let newCount = 0;

for (const row of status) {
  if (!IS_TEST(row.path) && !(row.old && IS_TEST(row.old))) continue;
  if (row.code === "A") { newCount++; continue; }
  if (!TOUCHED.includes(row.code)) continue;
  const counts = numstat.get(row.path) || numstat.get(row.old) || { add: 0, del: 0 };
  if (row.code === "R") {
    lines.push(`R ${row.old} -> ${row.path} +${counts.add} -${counts.del}`);
  } else {
    lines.push(`${row.code} ${row.path} +${counts.add} -${counts.del}`);
  }
  touched.push(row.path);
  if (row.code === "M" || row.code === "R") {
    const reason = inspectWeakening(row.path, row.old);
    if (reason) weakened.push({ path: row.path, reason });
  }
}

// Untracked test files count as new when no explicit --head is given.
if (!HEAD) {
  const others = git(["ls-files", "--others", "--exclude-standard", "-z"]).split("\0").filter((x) => x.length);
  for (const p of others) if (IS_TEST(p)) newCount++;
}

for (const l of lines) console.log(l);
console.log(`test-diff: touched=${touched.length} new=${newCount}`);

if (!PLAN) {
  if (weakened.length) {
    for (const w of weakened) console.log(`WEAKENED ${w.path}: ${w.reason}`);
    process.exit(1);
  }
  process.exit(0);
}

// --plan: compare touched tests with the "## Existing tests changed" section.
let planText;
try { planText = fs.readFileSync(PLAN, "utf8"); } catch { die(2, `test-diff: cannot read plan ${PLAN}`); }
const hm = planText.match(/^##\s+(?:\d+\.\s+)?Existing tests changed[^\n]*(?:\r?\n|$)/mi);
let body = "";
if (hm) {
  const after = planText.slice(hm.index + hm[0].length);
  const next = after.match(/^## /m);
  body = next ? after.slice(0, next.index) : after;
}
const named = new Map(); // path -> reason (may be empty)
for (const line of body.split("\n")) {
  const m = line.match(/^-\s+(.+?)\s*::\s*(.*)$/);
  if (m) named.set(m[1].trim().replace(/^`|`$/g, ""), m[2].trim());
}

let fail = false;
for (const p of touched) {
  if (!named.has(p)) { console.log(`UNNAMED ${p}`); fail = true; }
  else if (!named.get(p)) { console.log(`NOREASON ${p}`); fail = true; }
}
for (const w of weakened) {
  if (named.has(w.path) && named.get(w.path)) {
    console.log(`WARN weakened ${w.path}: ${w.reason}`);
  } else {
    console.log(`WEAKENED ${w.path}: ${w.reason}`);
    fail = true;
  }
}
const touchedSet = new Set(touched);
for (const p of named.keys()) {
  if (!touchedSet.has(p)) console.log(`UNTOUCHED ${p}`);
}
process.exit(fail ? 1 : 0);
