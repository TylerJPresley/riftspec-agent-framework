#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * Riftspec Engineering — Deterministic Verification Gate
 * Zero npm dependencies · Node.js 20+
 *
 * Verifies:
 *  1. JS syntax of scripts/riftspec-engineering-verify.mjs and scripts/audit.mjs
 *  2. SKILL.md YAML frontmatter (`name` matches directory name, required fields present)
 *  3. Recursive relative Markdown link integrity & zero personal-path leaks
 *  4. Every reference file under references/ is routed in SKILL.md (0 orphans)
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_SKILL_ROOT = path.resolve(__dirname, '..');

function readSkillVersion(root) {
  try {
    const raw = fs.readFileSync(path.join(root, 'SKILL.md'), 'utf8');
    const fm = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    const m = fm && fm[1].match(/^\s+version:\s*["']?([^"'\s]+)["']?\s*$/m);
    if (m) return m[1];
  } catch {
    // Fall back to framework version
  }
  for (const base of [root, DEFAULT_SKILL_ROOT]) {
    try {
      const visionPath = path.resolve(base, '..', 'riftspec-lifecycle', 'references', 'vision.md');
      const m = fs.readFileSync(visionPath, 'utf8').match(/^Version:\s*([^\r\n]+)/m);
      if (m) return m[1].trim();
    } catch {
      // continue
    }
    try {
      const pkgPath = path.resolve(base, '..', '..', 'package.json');
      const ver = JSON.parse(fs.readFileSync(pkgPath, 'utf8')).version;
      if (ver) return String(ver).trim();
    } catch {
      // continue
    }
  }
  return 'unknown';
}

function printHelp(version) {
  process.stdout.write(
`riftspec-engineering-verify v${version} — Deterministic gate for Riftspec Engineering

Usage:
  node scripts/riftspec-engineering-verify.mjs [options]

Options:
  --skill-root <dir>   Verify an alternate skill directory (default: parent of scripts/)
  -V, --version        Print script version and exit 0
  -h, --help           Show this help message and exit 0

Exit codes:
  0  All checks passed
  1  One or more verification checks failed
  2  Invalid CLI usage or missing flag value
`
  );
}

function parseArgs(argv) {
  let skillRoot = DEFAULT_SKILL_ROOT;
  let showHelp = false;
  let showVersion = false;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      showHelp = true;
      continue;
    }
    if (arg === '-V' || arg === '--version') {
      showVersion = true;
      continue;
    }
    if (arg === '--skill-root') {
      const next = argv[i + 1];
      if (!next || next.startsWith('-')) {
        process.stderr.write(
          'Error: --skill-root requires a directory path.\n' +
          'Run with --help for usage examples.\n'
        );
        process.exit(2);
      }
      skillRoot = path.resolve(next);
      i++;
      continue;
    }
    process.stderr.write(
      `Error: unknown argument '${arg}'.\n` +
      'Run with --help for supported options.\n'
    );
    process.exit(2);
  }
  if (showHelp) {
    printHelp(readSkillVersion(skillRoot));
    process.exit(0);
  }
  if (showVersion) {
    process.stdout.write(`riftspec-engineering-verify ${readSkillVersion(skillRoot)}\n`);
    process.exit(0);
  }
  return { skillRoot };
}

const { skillRoot: SKILL_ROOT } = parseArgs(process.argv.slice(2));
const failures = [];
const passes = [];

function pass(msg) { passes.push(`PASS: ${msg}`); }
function fail(msg) { failures.push(`FAIL: ${msg}`); }

function walkFiles(dir, ext) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full, ext));
    else if (!ext || entry.name.endsWith(ext)) out.push(full);
  }
  return out;
}

// 1. JS syntax check for bundled scripts
for (const scriptName of ['riftspec-engineering-verify.mjs', 'audit.mjs']) {
  const scriptPath = path.join(SKILL_ROOT, 'scripts', scriptName);
  if (!fs.existsSync(scriptPath)) {
    fail(`Missing script: scripts/${scriptName}`);
    continue;
  }
  try {
    execFileSync(process.execPath, ['--check', scriptPath], { stdio: 'pipe' });
    pass(`JS syntax scripts/${scriptName}`);
  } catch (err) {
    fail(`JS syntax error in scripts/${scriptName}: ${err.stderr?.toString() || err.message}`);
  }
}

// 2. SKILL.md frontmatter
const skillMdPath = path.join(SKILL_ROOT, 'SKILL.md');
let skillMdText = '';
if (!fs.existsSync(skillMdPath)) {
  fail(`Missing SKILL.md at ${skillMdPath}`);
} else {
  skillMdText = fs.readFileSync(skillMdPath, 'utf8');
  const fm = skillMdText.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!fm) {
    fail('SKILL.md missing YAML frontmatter');
  } else {
    const body = fm[1];
    const nameMatch = body.match(/^name:\s*["']?([a-z0-9-]+)["']?\s*$/m);
    const descMatch = body.match(/^description:\s*(.+)$/m);
    const descVal = descMatch ? descMatch[1].trim().replace(/^["']|["']$/g, '').trim() : '';
    const dirName = path.basename(SKILL_ROOT);
    if (!nameMatch) fail('SKILL.md frontmatter missing name');
    else if (nameMatch[1] !== dirName) fail(`SKILL.md name (${nameMatch[1]}) !== dir (${dirName})`);
    if (!descVal) fail('SKILL.md frontmatter missing non-empty description');
    if (nameMatch && nameMatch[1] === dirName && descVal) {
      pass(`Frontmatter SKILL.md (${nameMatch[1]})`);
    }
  }
}

// 3. Markdown link & personal-path hygiene (recursive)
const mdFiles = walkFiles(SKILL_ROOT, '.md');
const personalPathRe = /(file:\/\/\/|\/Users\/[A-Za-z0-9._-]+\/|\/home\/[A-Za-z0-9._-]+\/|[A-Za-z]:\\Users\\)/;
const linkRe = /\[[^\]]+\]\(([^)#\s]+)(?:#[^)\s]*)?(?:\s+"[^"]*")?\)/g;
let linkErrors = 0;

for (const file of mdFiles) {
  const relFile = path.relative(SKILL_ROOT, file);
  const text = fs.readFileSync(file, 'utf8');
  if (personalPathRe.test(text)) {
    fail(`Personal path leak in ${relFile}`);
    linkErrors++;
  }
  const stripped = text.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]+`/g, '');
  let m;
  while ((m = linkRe.exec(stripped)) !== null) {
    const target = m[1];
    if (/^(https?:|mailto:|#)/.test(target)) continue;
    const resolved = path.resolve(path.dirname(file), target);
    if (!fs.existsSync(resolved)) {
      fail(`Broken relative link in ${relFile}: ${target}`);
      linkErrors++;
    }
  }
}
if (linkErrors === 0 && mdFiles.length > 0) {
  pass(`Markdown link & path hygiene (${mdFiles.length} files)`);
}

// 4. Orphan & router integrity check: references/ non-empty, every file routed, every routed path exists
const refFiles = walkFiles(path.join(SKILL_ROOT, 'references'), '.md');
if (refFiles.length === 0) {
  fail('Missing or empty references/ directory (0 reference files found)');
} else {
  let orphanCount = 0;
  for (const ref of refFiles) {
    const relRef = path.relative(SKILL_ROOT, ref).split(path.sep).join('/');
    if (!skillMdText.includes(relRef)) {
      fail(`Orphan reference file not routed in SKILL.md: ${relRef}`);
      orphanCount++;
    }
  }
  if (orphanCount === 0) {
    pass(`SKILL.md routes all ${refFiles.length} reference files (0 orphans)`);
  }
}

if (skillMdText) {
  const routedRe = /`((?:references|scripts)\/[A-Za-z0-9._/-]+\.(?:md|mjs))`/g;
  const routedPaths = new Set();
  let rm;
  while ((rm = routedRe.exec(skillMdText)) !== null) {
    routedPaths.add(rm[1]);
  }
  let missingRouted = 0;
  for (const relPath of routedPaths) {
    const full = path.join(SKILL_ROOT, relPath);
    if (!fs.existsSync(full)) {
      fail(`SKILL.md routes missing path: ${relPath}`);
      missingRouted++;
    }
  }
  if (routedPaths.size === 0) {
    fail('SKILL.md does not route any references/ or scripts/ paths');
  } else if (missingRouted === 0) {
    pass(`SKILL.md routed paths verified on disk (${routedPaths.size} paths)`);
  }
}

for (const p of passes) process.stdout.write(`${p}\n`);
for (const f of failures) process.stderr.write(`${f}\n`);

if (failures.length > 0) {
  process.stderr.write(`\nverify: FAILED (${failures.length} issue(s))\n`);
  process.exit(1);
}
process.stdout.write('\nverify: ALL CHECKS PASSED\n');
process.exit(0);
