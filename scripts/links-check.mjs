#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// links-check.mjs: verify tracked Markdown files have no broken relative file links
// or broken local/cross-file GitHub heading anchors.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const EXCLUDED_DIR_RE = /(?:^|\/)(?:_internal|\.git|node_modules)(?:\/|$)/;
const EXTERNAL_SCHEME_RE = /^(?:https?:|mailto:|tel:|data:|javascript:)/i;
// Exact-length CommonMark inline code span on a single line.
const CODE_SPAN = /(?<!`)(`+)(?!`)([\s\S]*?)(?<!`)\1(?!`)/g;

function safeDecode(str) {
  try {
    return decodeURIComponent(str);
  } catch {
    return str;
  }
}

function stripNonCodeMarkdown(text) {
  return text
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/\*\*|~~|\*/g, "")
    .replace(/(^|[^\p{L}\p{N}_])_([^_]+)_(?=$|[^\p{L}\p{N}_])/gu, "$1$2");
}

export function githubSlug(headingText) {
  // Preserve text inside inline code spans verbatim (e.g. `_internal/`) while stripping outer backticks
  // and CommonMark single-space padding before stripping surrounding non-code Markdown syntax.
  const codeSpans = [];
  const withPlaceholders = headingText.replace(CODE_SPAN, (_, _ticks, inner) => {
    const text =
      inner.length >= 2 && inner.startsWith(" ") && inner.endsWith(" ") && /[^ ]/.test(inner)
        ? inner.slice(1, -1)
        : inner;
    return `\u0000${codeSpans.push(text) - 1}\u0000`;
  });
  const plain = stripNonCodeMarkdown(withPlaceholders).replace(
    /\u0000(\d+)\u0000/g,
    (_, idx) => codeSpans[Number(idx)]
  );

  return plain
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}_ -]/gu, "")
    .replace(/ /g, "-");
}

function updateFenceState(line, fence) {
  if (!fence) {
    const open = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (open) {
      const ch = open[1][0];
      // Backtick info strings cannot contain backticks in CommonMark
      if (ch === "`" && open[2].includes("`")) return null;
      return { ch, len: open[1].length };
    }
    return null;
  }
  const close = line.match(/^ {0,3}(`{3,}|~{3,})\s*$/);
  if (close && close[1][0] === fence.ch && close[1].length >= fence.len) {
    return null;
  }
  return fence;
}

export function extractHeadingSlugs(markdownText) {
  const slugs = new Set();
  const seenCounts = new Map();
  let fence = null;

  for (const rawLine of markdownText.split(/\r?\n/)) {
    const nextFence = updateFenceState(rawLine, fence);
    if (nextFence !== fence) {
      fence = nextFence;
      continue;
    }
    if (fence) continue;

    const hm = rawLine.match(/^ {0,3}#{1,6}[ \t]+(.+?)(?:[ \t]+#+[ \t]*)?$/);
    if (!hm) continue;

    const base = githubSlug(hm[1]);
    if (!base) continue;

    let count = seenCounts.get(base) || 0;
    let candidate = count === 0 ? base : `${base}-${count}`;
    while (slugs.has(candidate)) {
      count++;
      candidate = `${base}-${count}`;
    }
    seenCounts.set(base, count + 1);
    slugs.add(candidate);
  }

  return slugs;
}

function replaceInlineCode(line) {
  return line.replace(CODE_SPAN, "CODE");
}

function extractDestination(rawDest) {
  const trimmed = rawDest.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("<")) {
    const close = trimmed.indexOf(">");
    if (close > 1) return trimmed.slice(1, close).trim();
  }
  return trimmed.split(/\s+/)[0];
}

function walkMarkdown(rootDir, currentDir = rootDir, out = []) {
  for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
    if (entry.name === "_internal" || entry.name === ".git" || entry.name === "node_modules") {
      continue;
    }
    const abs = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      walkMarkdown(rootDir, abs, out);
    } else if (entry.isFile() && entry.name.endsWith(".md") && !entry.name.endsWith(".template.md")) {
      out.push(path.relative(rootDir, abs).split(path.sep).join("/"));
    }
  }
  return out;
}

function listMarkdownFiles(rootDir) {
  const gitMarker = path.join(rootDir, ".git");
  if (fs.existsSync(gitMarker)) {
    const raw = execFileSync("git", ["ls-files", "-z", "--", "*.md"], {
      cwd: rootDir,
      encoding: "utf8",
    });
    return raw
      .split("\0")
      .filter(Boolean)
      .filter((rel) => !EXCLUDED_DIR_RE.test(rel) && !rel.endsWith(".template.md"))
      .filter((rel) => fs.existsSync(path.join(rootDir, rel)))
      .sort();
  }
  return walkMarkdown(rootDir).sort();
}

export function checkLinks(rootDir) {
  const resolvedRoot = path.resolve(rootDir);
  const files = listMarkdownFiles(resolvedRoot);
  const headingCache = new Map();
  const problems = [];

  const getHeadings = (absPath) => {
    if (!headingCache.has(absPath)) {
      const text = fs.readFileSync(absPath, "utf8");
      headingCache.set(absPath, extractHeadingSlugs(text));
    }
    return headingCache.get(absPath);
  };

  for (const rel of files) {
    const absFile = path.join(resolvedRoot, rel);
    const text = fs.readFileSync(absFile, "utf8");
    const lines = text.split(/\r?\n/);
    let fence = null;

    for (let idx = 0; idx < lines.length; idx++) {
      const rawLine = lines[idx];
      const nextFence = updateFenceState(rawLine, fence);
      if (nextFence !== fence) {
        fence = nextFence;
        continue;
      }
      if (fence) continue;

      const cleaned = replaceInlineCode(rawLine);
      const linkRe = /!?\[((?:\[[^\]]*\]|[^\[\]])*)\]\(([^)\n]+)\)/g;
      for (const match of cleaned.matchAll(linkRe)) {
        const dest = extractDestination(match[2]);
        if (!dest || EXTERNAL_SCHEME_RE.test(dest)) continue;

        const hashIdx = dest.indexOf("#");
        const filePart = hashIdx === -1 ? dest : dest.slice(0, hashIdx);
        const hashPart = hashIdx === -1 ? "" : dest.slice(hashIdx + 1);
        const lineNum = idx + 1;

        if (!filePart) {
          const anchor = safeDecode(hashPart).toLowerCase();
          if (anchor && !getHeadings(absFile).has(anchor)) {
            problems.push(`${rel}:${lineNum}: broken anchor #${hashPart}`);
          }
          continue;
        }

        const decodedPath = safeDecode(filePart);
        const targetAbs = path.resolve(path.dirname(absFile), decodedPath);
        if (!fs.existsSync(targetAbs)) {
          problems.push(`${rel}:${lineNum}: broken link ${dest}`);
          continue;
        }

        if (hashPart && fs.statSync(targetAbs).isFile()) {
          const anchor = safeDecode(hashPart).toLowerCase();
          if (anchor && !getHeadings(targetAbs).has(anchor)) {
            problems.push(`${rel}:${lineNum}: broken anchor ${dest}`);
          }
        }
      }
    }
  }

  return { filesChecked: files.length, problems };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const argv = process.argv.slice(2);
  const rootIdx = argv.indexOf("--root");
  const rootDir =
    rootIdx >= 0 && argv[rootIdx + 1]
      ? path.resolve(argv[rootIdx + 1])
      : path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

  const { filesChecked, problems } = checkLinks(rootDir);
  if (problems.length > 0) {
    for (const p of problems) console.error(p);
    console.error(`links-check: ${problems.length} broken link(s) across ${filesChecked} markdown file(s)`);
    process.exit(1);
  }
  console.log(`links-check: OK (${filesChecked} markdown files checked)`);
}
