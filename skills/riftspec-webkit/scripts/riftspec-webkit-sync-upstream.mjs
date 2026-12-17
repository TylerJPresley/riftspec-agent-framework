#!/usr/bin/env node
/**
 * Fetch and SHA-256 verify optional pinned upstream web-design references from upstream-lock.json
 * into references/upstream/ (gitignored). Zero external npm dependencies; Node.js 20+.
 *
 * Usage:
 *   node scripts/riftspec-webkit-sync-upstream.mjs                # download pinned commits & verify SHA-256
 *   node scripts/riftspec-webkit-sync-upstream.mjs --check        # verify local references/upstream/ matches lockfile SHA-256
 *   node scripts/riftspec-webkit-sync-upstream.mjs --update-lock  # resolve latest main SHAs & refresh upstream-lock.json for review
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const FETCH_TIMEOUT_MS = 15000;

function sha256(buf) {
  return crypto.createHash("sha256").update(buf).digest("hex");
}

function resolveContained(rootDir, relPath) {
  if (!relPath || typeof relPath !== "string" || relPath.includes("\0") || path.isAbsolute(relPath)) {
    throw new Error(`Unsafe relative path: "${relPath}"`);
  }
  const normalized = relPath.replace(/\\/g, "/");
  const segments = normalized.split("/");
  if (segments.some((s) => s === "" || s === "." || s === "..")) {
    throw new Error(`Unsafe path segment in "${relPath}"`);
  }
  const resolvedRoot = path.resolve(rootDir);
  const target = path.resolve(resolvedRoot, normalized);
  if (!target.startsWith(resolvedRoot + path.sep)) {
    throw new Error(`Path escapes upstream directory: "${relPath}"`);
  }
  return target;
}

function parseArgs(argv) {
  const opts = {
    check: false,
    updateLock: false,
    lockPath: path.join(ROOT, "upstream-lock.json"),
    destDir: path.join(ROOT, "references", "upstream"),
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--check") opts.check = true;
    else if (a === "--update-lock") opts.updateLock = true;
    else if (a === "--lock") {
      if (!argv[i + 1] || argv[i + 1].startsWith("-")) throw new Error("--lock requires a file path");
      opts.lockPath = path.resolve(argv[++i]);
    } else if (a === "--dest") {
      if (!argv[i + 1] || argv[i + 1].startsWith("-")) throw new Error("--dest requires a directory path");
      opts.destDir = path.resolve(argv[++i]);
    } else if (a === "--help" || a === "-h") {
      console.log("Usage: node scripts/riftspec-webkit-sync-upstream.mjs [--check | --update-lock] [--lock <path>] [--dest <dir>]");
      process.exit(0);
    } else {
      throw new Error(`Unknown argument: ${a}`);
    }
  }
  if (opts.check && opts.updateLock) {
    throw new Error("--check and --update-lock are mutually exclusive");
  }
  return opts;
}

function readLock(lockPath) {
  if (!fs.existsSync(lockPath)) throw new Error(`Missing lockfile: ${lockPath}`);
  const data = JSON.parse(fs.readFileSync(lockPath, "utf8"));
  if (!Array.isArray(data.entries) || data.entries.length === 0) {
    throw new Error(`Invalid lockfile (missing entries array): ${lockPath}`);
  }
  for (const e of data.entries) {
    if (!/^[a-f0-9]{40}$/.test(e.commit || "")) throw new Error(`Invalid 40-char commit SHA for ${e.dest}`);
    if (!/^[a-f0-9]{64}$/.test(e.sha256 || "")) throw new Error(`Invalid 64-char sha256 for ${e.dest}`);
    if (!e.repo || !e.path || !e.dest || !e.skill) throw new Error(`Incomplete lock entry: ${JSON.stringify(e)}`);
  }
  return data;
}

function validateSkillFrontmatter(destRel, buf) {
  if (!destRel.endsWith("/SKILL.md")) return;
  const txt = buf.toString("utf8");
  const fm = txt.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!fm || !/^name:\s*\S+/m.test(fm[1]) || !/^description:\s*\S+/m.test(fm[1])) {
    throw new Error(`Invalid SKILL.md frontmatter in ${destRel}`);
  }
}

async function fetchPinned(entry) {
  const url = `https://raw.githubusercontent.com/${entry.repo}/${entry.commit}/${entry.path}`;
  const res = await fetch(url, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    headers: { "User-Agent": "riftspec-webkit-sync/1.0" },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${url}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length === 0) throw new Error(`Empty (0-byte) response from ${url}`);
  return buf;
}

async function resolveLatestCommit(repo) {
  const url = `https://api.github.com/repos/${repo}/commits/main`;
  const res = await fetch(url, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    headers: { "User-Agent": "riftspec-webkit-sync/1.0" },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} resolving HEAD for ${repo}`);
  const data = await res.json();
  if (!/^[a-f0-9]{40}$/.test(data.sha || "")) throw new Error(`Unexpected commit SHA for ${repo}: ${data.sha}`);
  return data.sha;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const lock = readLock(opts.lockPath);

  if (opts.check) {
    let failures = 0;
    for (const entry of lock.entries) {
      const dest = resolveContained(opts.destDir, entry.dest);
      if (!fs.existsSync(dest)) {
        console.error(`MISSING: ${entry.dest}`);
        failures++;
        continue;
      }
      const buf = fs.readFileSync(dest);
      if (buf.length === 0) {
        console.error(`EMPTY: ${entry.dest}`);
        failures++;
        continue;
      }
      const actual = sha256(buf);
      if (actual !== entry.sha256) {
        console.error(`CHECKSUM MISMATCH: ${entry.dest}\n  expected: ${entry.sha256}\n  actual:   ${actual}`);
        failures++;
        continue;
      }
      try {
        validateSkillFrontmatter(entry.dest, buf);
      } catch (err) {
        console.error(`INVALID: ${err.message}`);
        failures++;
        continue;
      }
      console.log(`OK: ${entry.dest} (${entry.commit.slice(0, 10)})`);
    }
    process.exitCode = failures > 0 ? 1 : 0;
    return;
  }

  if (opts.updateLock) {
    const repoCommits = new Map();
    for (const entry of lock.entries) {
      if (!repoCommits.has(entry.repo)) {
        const latest = await resolveLatestCommit(entry.repo);
        repoCommits.set(entry.repo, latest);
      }
    }
    const updatedEntries = [];
    for (const entry of lock.entries) {
      const next = { ...entry, commit: repoCommits.get(entry.repo) };
      const buf = await fetchPinned(next);
      validateSkillFrontmatter(next.dest, buf);
      next.sha256 = sha256(buf);
      const changed = next.commit !== entry.commit || next.sha256 !== entry.sha256;
      console.log(`${changed ? "UPDATED" : "UNCHANGED"}: ${next.dest} @ ${next.commit.slice(0, 10)} (${next.sha256.slice(0, 12)})`);
      updatedEntries.push(next);
    }
    const nextLock = {
      schemaVersion: lock.schemaVersion || 1,
      updatedAt: new Date().toISOString().slice(0, 10),
      entries: updatedEntries,
    };
    fs.writeFileSync(opts.lockPath, JSON.stringify(nextLock, null, 2) + "\n", "utf8");
    console.log(`Wrote ${opts.lockPath}. Review diff before running sync-upstream.mjs.`);
    return;
  }

  // Default: fetch strictly from pinned commit SHAs and verify exact SHA-256 before writing
  let failures = 0;
  for (const entry of lock.entries) {
    try {
      const dest = resolveContained(opts.destDir, entry.dest);
      const buf = await fetchPinned(entry);
      const actual = sha256(buf);
      if (actual !== entry.sha256) {
        throw new Error(`SHA-256 mismatch for ${entry.dest} (expected ${entry.sha256}, got ${actual}) — refusing to write`);
      }
      validateSkillFrontmatter(entry.dest, buf);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, buf);
      console.log(`SYNCED: ${entry.dest} (${buf.length} B, sha256:${actual.slice(0, 12)})`);
    } catch (err) {
      console.error(`FAIL: ${entry.dest}: ${err.message}`);
      failures++;
    }
  }
  process.exitCode = failures > 0 ? 1 : 0;
}

main().catch((err) => {
  console.error(`ERROR: ${err.message}`);
  process.exitCode = 1;
});
