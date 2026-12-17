#!/usr/bin/env node
/**
 * Zero-dependency quality, lockfile, CSS, and WCAG 2.1 AA + 1.4.11 verification gate for Riftspec Webkit.
 * Runs cleanly from the standalone repo, embedded inside Riftspec Agent Framework, or inside any installed harness.
 * Supports --obsidian-css <path> override for negative unit tests.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SKILL_ROOT = path.resolve(__dirname, "..");

let failures = 0;
function fail(msg) {
  console.error(`FAIL: ${msg}`);
  failures++;
}
function pass(msg) {
  console.log(`PASS: ${msg}`);
}

function parseHexStrict(h, tokenName) {
  if (typeof h !== "string") {
    throw new Error(`Missing or non-string color for ${tokenName}`);
  }
  const m = h.trim().match(/^#([0-9a-fA-F]{6})$/);
  if (!m) {
    throw new Error(`Invalid 6-digit hex color "${h}" for ${tokenName}`);
  }
  const c = m[1];
  return {
    r: parseInt(c.slice(0, 2), 16),
    g: parseInt(c.slice(2, 4), 16),
    b: parseInt(c.slice(4, 6), 16),
  };
}

function lum({ r, g, b }) {
  // WCAG 2.1 sRGB linearization threshold (0.04045)
  const f = (v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

function contrastStrict(a, b, aName, bName) {
  const l1 = lum(parseHexStrict(a, aName));
  const l2 = lum(parseHexStrict(b, bName));
  const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  if (!Number.isFinite(ratio)) {
    throw new Error(`Non-finite contrast ratio for ${aName} / ${bName}`);
  }
  return ratio;
}

function stripCssComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

function extractTopLevelBlock(cssNoComments, selectorRegex) {
  const blocks = [];
  let match;
  while ((match = selectorRegex.exec(cssNoComments)) !== null) {
    const name = match[1];
    const openIdx = cssNoComments.indexOf("{", match.index);
    if (openIdx === -1) continue;
    let depth = 0;
    let endIdx = -1;
    for (let i = openIdx; i < cssNoComments.length; i++) {
      if (cssNoComments[i] === "{") depth++;
      else if (cssNoComments[i] === "}") {
        depth--;
        if (depth === 0) {
          endIdx = i;
          break;
        }
      }
    }
    if (endIdx !== -1) {
      blocks.push({ name, body: cssNoComments.slice(openIdx + 1, endIdx) });
      selectorRegex.lastIndex = endIdx + 1;
    }
  }
  return blocks;
}

let obsidianCssOverride = null;
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === "--obsidian-css") {
    if (!argv[i + 1]) {
      console.error("FAIL: --obsidian-css requires a path");
      process.exit(1);
    }
    obsidianCssOverride = path.resolve(argv[++i]);
  } else {
    console.error(`FAIL: Unknown argument ${argv[i]}`);
    process.exit(1);
  }
}

// 1. Check JS syntax on skill runtime scripts
const jsChecks = [
  "scripts/riftspec-webkit-sync-upstream.mjs",
  "scripts/riftspec-webkit-verify.mjs",
];
for (const rel of jsChecks) {
  const fp = path.join(SKILL_ROOT, rel);
  try {
    execFileSync(process.execPath, ["--check", fp], { stdio: "pipe" });
    pass(`JS syntax ${rel}`);
  } catch (err) {
    fail(`JS syntax ${rel}: ${err.message}`);
  }
}

// 2. Check SKILL.md frontmatter (name === dirname, description, metadata.version)
const skillMd = path.join(SKILL_ROOT, "SKILL.md");
if (!fs.existsSync(skillMd)) {
  fail(`Missing ${skillMd}`);
} else {
  const txt = fs.readFileSync(skillMd, "utf8");
  const fm = txt.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const nameMatch = fm && fm[1].match(/^name:\s*["']?([^"'\r\n]+)["']?\s*$/m);
  const descMatch = fm && fm[1].match(/^description:\s*\S+/m);
  const verMatch = fm && fm[1].match(/^\s+version:\s*["']?([^"'\r\n]+)["']?\s*$/m);
  const folder = path.basename(SKILL_ROOT);
  if (!fm || !nameMatch || !descMatch || !verMatch) {
    fail("Invalid YAML frontmatter in SKILL.md (need name, description, metadata.version)");
  } else if (nameMatch[1].trim() !== folder) {
    fail(`Frontmatter name "${nameMatch[1].trim()}" does not match folder "${folder}"`);
  } else {
    pass(`Frontmatter SKILL.md (${nameMatch[1].trim()} v${verMatch[1].trim()})`);
  }
}

// 3. Check relative Markdown links and personal-path hygiene (excluding optional references/upstream/)
const mdFiles = [skillMd].filter((p) => fs.existsSync(p));
const refsDir = path.join(SKILL_ROOT, "references");
if (fs.existsSync(refsDir)) {
  for (const e of fs.readdirSync(refsDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (e.isFile() && e.name.endsWith(".md")) {
      mdFiles.push(path.join(refsDir, e.name));
    }
  }
}
const mdFailuresBefore = failures;
const personalPathRegex = /\/home\/[a-z0-9_-]+|\/Users\/[A-Za-z0-9._-]+|[A-Za-z]:\\Users\\[A-Za-z0-9._-]+|file:\/\/\//i;
for (const fp of mdFiles) {
  const rel = path.relative(SKILL_ROOT, fp);
  const txt = fs.readFileSync(fp, "utf8");
  if (personalPathRegex.test(txt)) {
    fail(`Personal path leaked in ${rel}`);
  }
  for (const m of txt.matchAll(/\[[^\]]+\]\(([^)\s"]+)(?:\s+"[^"]*")?\)/g)) {
    const rawTarget = m[1].trim();
    const target = rawTarget.split("#")[0];
    if (!target || /^https?:\/\//i.test(target) || target.startsWith("mailto:")) continue;
    const resolved = path.resolve(path.dirname(fp), target);
    if (!fs.existsSync(resolved)) {
      fail(`Broken relative link in ${rel}: ${target}`);
    }
  }
}
if (failures === mdFailuresBefore) {
  pass(`Markdown link & path hygiene (${mdFiles.length} files)`);
}

// 4. Validate upstream-lock.json integrity
const lockPath = path.join(SKILL_ROOT, "upstream-lock.json");
const lockFailuresBefore = failures;
if (!fs.existsSync(lockPath)) {
  fail("Missing upstream-lock.json");
} else {
  try {
    const lock = JSON.parse(fs.readFileSync(lockPath, "utf8"));
    if (!Array.isArray(lock.entries) || lock.entries.length === 0) {
      fail("upstream-lock.json has empty entries");
    } else {
      for (const e of lock.entries) {
        if (!/^[a-f0-9]{40}$/.test(e.commit || "")) fail(`upstream-lock.json invalid commit SHA for ${e.dest}`);
        if (!/^[a-f0-9]{64}$/.test(e.sha256 || "")) fail(`upstream-lock.json invalid sha256 for ${e.dest}`);
        if (!e.license) fail(`upstream-lock.json missing license for ${e.dest}`);
        if (!e.dest || e.dest.includes("..") || path.isAbsolute(e.dest)) fail(`upstream-lock.json unsafe dest: ${e.dest}`);
      }
      if (failures === lockFailuresBefore) {
        pass(`upstream-lock.json pinned & valid (${lock.entries.length} files)`);
      }
    }
  } catch (err) {
    fail(`Invalid JSON in upstream-lock.json: ${err.message}`);
  }
}

// 5. Validate Layer 2 foundation.css + Layer 3 obsidian-daisyui-theme.css braces
const cssFiles = [
  ["assets/foundation.css", path.join(SKILL_ROOT, "assets", "foundation.css")],
  ["assets/obsidian-daisyui-theme.css", obsidianCssOverride || path.join(SKILL_ROOT, "assets", "obsidian-daisyui-theme.css")],
];
for (const [label, fp] of cssFiles) {
  if (!fs.existsSync(fp)) {
    fail(`Missing CSS asset: ${label}`);
    continue;
  }
  const clean = stripCssComments(fs.readFileSync(fp, "utf8"));
  const opens = (clean.match(/\{/g) || []).length;
  const closes = (clean.match(/\}/g) || []).length;
  if (opens !== closes || opens === 0) {
    fail(`Unbalanced or empty CSS braces in ${label} (${opens} vs ${closes})`);
  } else {
    pass(`CSS braces balanced in ${label} (${opens} blocks)`);
  }
}

// 6. Check Obsidian 28 required DaisyUI v5 tokens + 106 WCAG 2.1 AA & 1.4.11 contrast pairs
const obsidianPath = obsidianCssOverride || path.join(SKILL_ROOT, "assets", "obsidian-daisyui-theme.css");
const obsidianClean = stripCssComments(fs.readFileSync(obsidianPath, "utf8"));

const requiredV5 = [
  "--color-base-100","--color-base-200","--color-base-300","--color-base-content",
  "--color-primary","--color-primary-content","--color-secondary","--color-secondary-content",
  "--color-accent","--color-accent-content","--color-neutral","--color-neutral-content",
  "--color-info","--color-info-content","--color-success","--color-success-content",
  "--color-warning","--color-warning-content","--color-error","--color-error-content",
  "--radius-selector","--radius-field","--radius-box","--size-selector","--size-field","--border","--depth","--noise",
];

const surfaces = [
  "--color-base-100",
  "--color-base-200",
  "--color-base-300",
  "--ui-hero-bg",
  "--ui-action-bg",
  "--ui-code-bg",
];

let contrastChecks = 0;
const contrastFailuresBefore = failures;
const themeBlocks = extractTopLevelBlock(obsidianClean, /\[data-theme="(obsidian-(?:dark|light))"\]\s*\{/g);
const seenThemes = new Set();

for (const { name, body } of themeBlocks) {
  seenThemes.add(name);
  const v = {};
  for (const vm of body.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)) {
    v[vm[1]] = vm[2].trim();
  }
  const missing = requiredV5.filter((k) => !(k in v));
  if (missing.length) fail(`${name} missing DaisyUI v5 tokens: ${missing.join(", ")}`);

  const pairs = [];
  for (const fg of ["--color-base-content", "--ui-text-muted", "--ui-text-faint"]) {
    for (const bg of surfaces) {
      pairs.push([`${fg} / ${bg}`, fg, bg, 4.5]);
    }
  }
  for (const sem of ["primary", "secondary", "accent", "neutral", "info", "success", "warning", "error"]) {
    pairs.push([`${sem}-content / ${sem}`, `--color-${sem}-content`, `--color-${sem}`, 4.5]);
  }
  for (const acc of ["primary", "secondary", "accent", "info", "success", "warning", "error"]) {
    for (const bg of ["--color-base-100", "--color-base-200", "--ui-code-bg"]) {
      pairs.push([`${acc} / ${bg}`, `--color-${acc}`, bg, 4.5]);
    }
  }
  for (const bg of ["--color-base-100", "--color-base-200", "--ui-hero-bg", "--ui-code-bg"]) {
    pairs.push([`control-border / ${bg} (WCAG 1.4.11)`, "--ui-control-border", bg, 3.0]);
  }
  pairs.push(["base-300 / base-100", "--color-base-300", "--color-base-100", 1.2]);
  pairs.push(["border-strong / base-200", "--ui-border-strong", "--color-base-200", 1.5]);

  for (const [desc, fg, bg, min] of pairs) {
    contrastChecks++;
    try {
      const c = contrastStrict(v[fg], v[bg], fg, bg);
      if (c < min) fail(`[${name}] ${desc} = ${c.toFixed(2)}:1 (< ${min})`);
    } catch (err) {
      fail(`[${name}] ${desc}: ${err.message}`);
    }
  }
}

if (!seenThemes.has("obsidian-dark") || !seenThemes.has("obsidian-light")) {
  fail(`Expected both obsidian-dark and obsidian-light themes, found: ${[...seenThemes].join(", ") || "none"}`);
} else if (failures === contrastFailuresBefore) {
  pass(`Obsidian WCAG 2.1 AA + 1.4.11 contrast & 28-token audit (${contrastChecks} pairs across dark + light)`);
}

if (failures > 0) {
  console.error(`\nverify: FAILED (${failures} issue(s))`);
  process.exitCode = 1;
} else {
  console.log("\nverify: ALL CHECKS PASSED");
}
