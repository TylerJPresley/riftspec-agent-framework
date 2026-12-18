// SPDX-License-Identifier: MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const SKILL_ROOT = path.join(REPO_ROOT, 'skills', 'riftspec-engineering');
const VERIFY = path.join(SKILL_ROOT, 'scripts', 'riftspec-engineering-verify.mjs');

function runVerify(args = []) {
  return spawnSync(process.execPath, [VERIFY, ...args], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
  });
}

function cloneSkillToTmp() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'riftspec-eng-test-'));
  const dest = path.join(tmp, 'riftspec-engineering');
  fs.cpSync(SKILL_ROOT, dest, { recursive: true });
  return { tmp, dest };
}

test('riftspec-engineering-verify passes cleanly on skills/riftspec-engineering', () => {
  const res = runVerify();
  assert.equal(res.status, 0, res.stderr || res.stdout);
  assert.match(res.stdout, /ALL CHECKS PASSED/);
  assert.match(res.stdout, /0 orphans/);
});

test('riftspec-engineering-verify prints help (exit 0), version (exit 0), and rejects bad flags (exit 2)', () => {
  const help = runVerify(['--help']);
  assert.equal(help.status, 0);
  assert.match(help.stdout, /Usage:/);

  const ver = runVerify(['--version']);
  assert.equal(ver.status, 0);
  assert.match(ver.stdout, /riftspec-engineering-verify/);

  const bad = runVerify(['--unknown-flag']);
  assert.equal(bad.status, 2);

  const missing = runVerify(['--skill-root', '--help']);
  assert.equal(missing.status, 2);
});

test('riftspec-engineering-verify fails when a reference file is orphaned', () => {
  const { tmp, dest } = cloneSkillToTmp();
  try {
    fs.writeFileSync(path.join(dest, 'references', 'core', 'unrouted.md'), '# Unrouted\n', 'utf8');
    const res = runVerify(['--skill-root', dest]);
    assert.equal(res.status, 1);
    assert.match(res.stderr, /Orphan reference file/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('riftspec-engineering-verify fails on broken relative Markdown links', () => {
  const { tmp, dest } = cloneSkillToTmp();
  try {
    const file = path.join(dest, 'references', 'core', 'principles.md');
    fs.appendFileSync(file, '\nSee [missing](does-not-exist.md).\n', 'utf8');
    const res = runVerify(['--skill-root', dest]);
    assert.equal(res.status, 1);
    assert.match(res.stderr, /Broken relative link/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('riftspec-engineering-verify fails closed when references/ is missing or empty', () => {
  const { tmp, dest } = cloneSkillToTmp();
  try {
    fs.rmSync(path.join(dest, 'references'), { recursive: true, force: true });
    const res = runVerify(['--skill-root', dest]);
    assert.equal(res.status, 1);
    assert.match(res.stderr, /Missing or empty references\//);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('riftspec-engineering-verify fails when SKILL.md routes a non-existent path', () => {
  const { tmp, dest } = cloneSkillToTmp();
  try {
    const skillMd = path.join(dest, 'SKILL.md');
    fs.appendFileSync(skillMd, '\n| `references/core/ghost.md` | Ghost | Missing |\n', 'utf8');
    const res = runVerify(['--skill-root', dest]);
    assert.equal(res.status, 1);
    assert.match(res.stderr, /SKILL\.md routes missing path: references\/core\/ghost\.md/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('riftspec-engineering-verify catches personal path leaks and ignores inline code link syntax', () => {
  const { tmp, dest } = cloneSkillToTmp();
  try {
    const file = path.join(dest, 'references', 'core', 'principles.md');
    fs.appendFileSync(file, '\nInline example `[not-a-link](missing.md)` should not fail.\n', 'utf8');
    const ok = runVerify(['--skill-root', dest]);
    assert.equal(ok.status, 0, ok.stderr || ok.stdout);

    fs.appendFileSync(file, '\nLeaked path: /Users/alice/secret/repo\n', 'utf8');
    const leaked = runVerify(['--skill-root', dest]);
    assert.equal(leaked.status, 1);
    assert.match(leaked.stderr, /Personal path leak/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('riftspec-engineering-verify rejects empty quoted description and ignores body YAML version snippets', () => {
  const { tmp, dest } = cloneSkillToTmp();
  try {
    const skillMd = path.join(dest, 'SKILL.md');
    fs.appendFileSync(skillMd, '\n```yaml\nmetadata:\n  version: "9.9.9"\n```\n', 'utf8');
    const ver = runVerify(['--skill-root', dest, '--version']);
    assert.equal(ver.status, 0);
    assert.doesNotMatch(ver.stdout, /9\.9\.9/);

    const raw = fs.readFileSync(skillMd, 'utf8');
    fs.writeFileSync(skillMd, raw.replace(/^description:.*$/m, 'description: ""'), 'utf8');
    const emptyDesc = runVerify(['--skill-root', dest]);
    assert.equal(emptyDesc.status, 1);
    assert.match(emptyDesc.stderr, /missing non-empty description/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
