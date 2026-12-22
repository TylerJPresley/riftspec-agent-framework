#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * Zero-dependency quality, link, orphan-reference, Web Axis 3 CSS, and WCAG 2.1 AA + 1.4.11 gate
 * for Riftspec Interfaces.
 * Runs cleanly from Riftspec Agent Framework or any installed harness.
 * Supports --theme-css <path> (alias --obsidian-css <path>) for verifying custom Web DaisyUI v5 brand overrides,
 * and --skill-root <path> for negative unit tests.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
let SKILL_ROOT = path.resolve(__dirname, "..");

const HELP_TEXT = `Usage: node riftspec-interfaces-verify.mjs [options]

Verify Riftspec Interfaces skill frontmatter, recursive Markdown links,
orphan references, and Web medium (web) Axis 3 theme CSS (balanced braces,
28 DaisyUI v5 tokens, no-JS fallback, and WCAG 2.1 AA + 1.4.11 pairs:
106 pairs in dual mode, or 53 pairs in single-mode light/dark).

Options:
  --theme-css <path>      Verify a custom Web medium DaisyUI v5 theme CSS override
  --obsidian-css <path>   Backward-compatible alias for --theme-css
  --mode <dual|light|dark>
                          Theme mode to verify (default: dual)
  --skill-root <path>     Override path to skills/riftspec-interfaces (for testing)
  -V, --version           Print skill version and exit 0
  -h, --help              Print this help and exit 0

Examples:
  node skills/riftspec-interfaces/scripts/riftspec-interfaces-verify.mjs
  node skills/riftspec-interfaces/scripts/riftspec-interfaces-verify.mjs --theme-css ./styles/acme-theme.css
  node skills/riftspec-interfaces/scripts/riftspec-interfaces-verify.mjs --theme-css ./theme.css --mode light

Exit codes:
  0  All verification checks passed
  1  One or more verification checks failed
  2  Invalid CLI usage or unknown flag`;

function readSkillVersion(rootDir) {
  const fp = path.join(rootDir, "SKILL.md");
  if (fs.existsSync(fp)) {
    const fm = fs.readFileSync(fp, "utf8").match(/^---\r?\n([\s\S]*?)\r?\n---/);
    const m = fm && fm[1].match(/^\s+version:\s*["']?([^"'\r\n]+)["']?\s*$/m);
    if (m) return m[1].trim();
  }
  for (const base of [rootDir, path.resolve(__dirname, "..")]) {
    const visionPath = path.resolve(base, "..", "riftspec-lifecycle", "references", "vision.md");
    if (fs.existsSync(visionPath)) {
      const m = fs.readFileSync(visionPath, "utf8").match(/^Version:\s*([^\r\n]+)/m);
      if (m) return m[1].trim();
    }
    const pkgPath = path.resolve(base, "..", "..", "package.json");
    if (fs.existsSync(pkgPath)) {
      try {
        const ver = JSON.parse(fs.readFileSync(pkgPath, "utf8")).version;
        if (ver) return String(ver).trim();
      } catch {
        // ignore malformed package.json
      }
    }
  }
  return "unknown";
}

function usageFail(msg) {
  console.error(`FAIL: ${msg}. Run with --help for usage.`);
  process.exit(2);
}

let themeCssOverride = null;
let themeMode = "dual";
let showHelp = false;
let showVersion = false;
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === "--theme-css" || argv[i] === "--obsidian-css") {
    const flag = argv[i];
    if (!argv[i + 1] || argv[i + 1].startsWith("-")) {
      usageFail(`${flag} requires a file path`);
    }
    themeCssOverride = path.resolve(argv[++i]);
  } else if (argv[i] === "--mode") {
    if (!argv[i + 1] || argv[i + 1].startsWith("-")) {
      usageFail("--mode requires a value (dual, light, or dark)");
    }
    const modeVal = argv[++i].trim().toLowerCase();
    if (modeVal !== "dual" && modeVal !== "light" && modeVal !== "dark") {
      usageFail(`Invalid --mode "${modeVal}" (expected dual, light, or dark)`);
    }
    themeMode = modeVal;
  } else if (argv[i] === "--skill-root") {
    if (!argv[i + 1] || argv[i + 1].startsWith("-")) {
      usageFail("--skill-root requires a directory path");
    }
    SKILL_ROOT = path.resolve(argv[++i]);
  } else if (argv[i] === "--help" || argv[i] === "-h") {
    showHelp = true;
  } else if (argv[i] === "--version" || argv[i] === "-V") {
    showVersion = true;
  } else {
    usageFail(`Unknown argument "${argv[i]}"`);
  }
}
if (showHelp) {
  console.log(HELP_TEXT);
  process.exit(0);
}
if (showVersion) {
  console.log(`riftspec-interfaces ${readSkillVersion(SKILL_ROOT)}`);
  process.exit(0);
}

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

function splitSelectorList(prelude) {
  const parts = [];
  let current = "";
  let parenDepth = 0;
  let bracketDepth = 0;
  let quote = null;
  for (let i = 0; i < prelude.length; i++) {
    const ch = prelude[i];
    if (quote) {
      current += ch;
      if (ch === "\\" && i + 1 < prelude.length) {
        current += prelude[++i];
      } else if (ch === quote) {
        quote = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
    } else if (ch === "(") {
      parenDepth++;
      current += ch;
    } else if (ch === ")") {
      parenDepth = Math.max(0, parenDepth - 1);
      current += ch;
    } else if (ch === "[") {
      bracketDepth++;
      current += ch;
    } else if (ch === "]") {
      bracketDepth = Math.max(0, bracketDepth - 1);
      current += ch;
    } else if (ch === "," && parenDepth === 0 && bracketDepth === 0) {
      const trimmed = current.trim();
      if (trimmed) parts.push(trimmed);
      current = "";
    } else {
      current += ch;
    }
  }
  const trimmed = current.trim();
  if (trimmed) parts.push(trimmed);
  return parts;
}

function extractTopLevelRules(cssNoComments) {
  const rules = [];
  const len = cssNoComments.length;
  let i = 0;
  while (i < len) {
    while (i < len && /\s/.test(cssNoComments[i])) i++;
    if (i >= len) break;

    const start = i;
    let quote = null;
    while (i < len) {
      const ch = cssNoComments[i];
      if (quote) {
        if (ch === "\\") {
          i += 2;
          continue;
        }
        if (ch === quote) quote = null;
        i++;
        continue;
      }
      if (ch === '"' || ch === "'") {
        quote = ch;
        i++;
        continue;
      }
      if (ch === "{" || ch === ";") break;
      i++;
    }
    if (i >= len) break;
    if (cssNoComments[i] === ";") {
      i++;
      continue;
    }

    const prelude = cssNoComments.slice(start, i).trim();
    const openIdx = i;
    let depth = 0;
    quote = null;
    let endIdx = -1;
    for (let j = openIdx; j < len; j++) {
      const ch = cssNoComments[j];
      if (quote) {
        if (ch === "\\") {
          j++;
          continue;
        }
        if (ch === quote) quote = null;
        continue;
      }
      if (ch === '"' || ch === "'") {
        quote = ch;
        continue;
      }
      if (ch === "{") depth++;
      else if (ch === "}") {
        depth--;
        if (depth === 0) {
          endIdx = j;
          break;
        }
      }
    }
    if (endIdx === -1) break;
    const body = cssNoComments.slice(openIdx + 1, endIdx);
    i = endIdx + 1;

    if (prelude.startsWith("@")) {
      if (/^@layer\b/i.test(prelude)) {
        rules.push(...extractTopLevelRules(body));
      }
      continue;
    }

    const selectors = splitSelectorList(prelude);
    if (selectors.length > 0) {
      rules.push({ selectors, body });
    }
  }
  return rules;
}

function walkMarkdown(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      walkMarkdown(full, out);
    } else if (e.isFile() && e.name.endsWith(".md")) {
      out.push(full);
    }
  }
  return out;
}

// 1. Check JS syntax on skill runtime scripts
const scriptsDir = path.join(SKILL_ROOT, "scripts");
const jsFiles = fs.existsSync(scriptsDir)
  ? fs.readdirSync(scriptsDir).filter((n) => n.endsWith(".mjs")).sort()
  : [];
if (jsFiles.length === 0) {
  fail("No runtime .mjs scripts found under scripts/");
} else {
  for (const name of jsFiles) {
    const rel = path.join("scripts", name);
    const fp = path.join(scriptsDir, name);
    try {
      execFileSync(process.execPath, ["--check", fp], { stdio: "pipe" });
      pass(`JS syntax ${rel}`);
    } catch (err) {
      fail(`JS syntax ${rel}: ${err.message}`);
    }
  }
}

// 2. Check SKILL.md frontmatter (name === dirname, description)
const skillMd = path.join(SKILL_ROOT, "SKILL.md");
let skillText = "";
if (!fs.existsSync(skillMd)) {
  fail(`Missing ${skillMd}`);
} else {
  skillText = fs.readFileSync(skillMd, "utf8");
  const fm = skillText.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const nameMatch = fm && fm[1].match(/^name:\s*["']?([^"'\r\n]+)["']?\s*$/m);
  const descMatch = fm && fm[1].match(/^description:\s*(.+)$/m);
  const descVal = descMatch ? descMatch[1].trim().replace(/^["']|["']$/g, "").trim() : "";
  const folder = path.basename(SKILL_ROOT);
  if (!fm || !nameMatch || !descVal) {
    fail("Invalid YAML frontmatter in SKILL.md (need non-empty name, description)");
  } else if (nameMatch[1].trim() !== folder) {
    fail(`Frontmatter name "${nameMatch[1].trim()}" does not match folder "${folder}"`);
  } else {
    pass(`Frontmatter SKILL.md (${nameMatch[1].trim()})`);
  }
}

// 3. Recursive Markdown link, personal-path, and orphan-reference hygiene
const refsDir = path.join(SKILL_ROOT, "references");
const refFiles = walkMarkdown(refsDir);
const mdFiles = [skillMd, ...refFiles].filter((p) => fs.existsSync(p));
const mdFailuresBefore = failures;
const personalPathRegex = /\/home\/[a-z0-9_-]+|\/Users\/[A-Za-z0-9._-]+|[A-Za-z]:\\Users\\[A-Za-z0-9._-]+|file:\/\/\//i;

for (const fp of mdFiles) {
  const rel = path.relative(SKILL_ROOT, fp).split(path.sep).join("/");
  const txt = fs.readFileSync(fp, "utf8");
  if (personalPathRegex.test(txt)) {
    fail(`Personal path leaked in ${rel}`);
  }
  const stripped = txt.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]+`/g, "");
  for (const m of stripped.matchAll(/\[[^\]]+\]\(([^)\s"]+)(?:\s+"[^"]*")?\)/g)) {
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

// 4. Orphan & router integrity check: every .md under references/ routed, and every routed path exists on disk
const orphanFailuresBefore = failures;
if (refFiles.length === 0) {
  fail("No reference files found under references/");
} else {
  for (const fp of refFiles) {
    const rel = path.relative(SKILL_ROOT, fp).split(path.sep).join("/");
    if (!skillText.includes(rel)) {
      fail(`Orphan reference not routed in SKILL.md: ${rel}`);
    }
  }
  if (failures === orphanFailuresBefore) {
    pass(`SKILL.md routes all ${refFiles.length} reference files (0 orphans)`);
  }
}

if (skillText) {
  const routedFailuresBefore = failures;
  const routedRe = /`((?:references|assets|scripts)\/[A-Za-z0-9._/-]+\.(?:md|css|mjs))`/g;
  const routedPaths = new Set();
  for (const rm of skillText.matchAll(routedRe)) {
    routedPaths.add(rm[1]);
  }
  if (routedPaths.size === 0) {
    fail("SKILL.md does not route any references/, assets/, or scripts/ paths");
  } else {
    for (const relPath of routedPaths) {
      if (!fs.existsSync(path.join(SKILL_ROOT, relPath))) {
        fail(`SKILL.md routes missing path: ${relPath}`);
      }
    }
    if (failures === routedFailuresBefore) {
      pass(`SKILL.md routed paths verified on disk (${routedPaths.size} paths)`);
    }
  }
}

// 5. Verify zero external upstream lockfile / fetcher baggage
for (const forbidden of ["upstream-lock.json", "scripts/riftspec-webkit-sync-upstream.mjs"]) {
  if (fs.existsSync(path.join(SKILL_ROOT, forbidden))) {
    fail(`Unexpected external upstream file present: ${forbidden}`);
  }
}

// 6. Validate Web medium (web) Axis 3 foundation.css + active theme CSS braces
const themePath = themeCssOverride || path.join(SKILL_ROOT, "assets", "obsidian-daisyui-theme.css");
const themeLabel = themeCssOverride ? path.basename(themeCssOverride) : "assets/obsidian-daisyui-theme.css";
const cssFiles = [
  ["assets/foundation.css", path.join(SKILL_ROOT, "assets", "foundation.css")],
  [themeLabel, themePath],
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

// 7. Check Web medium (web) Axis 3 theme: 28 required DaisyUI v5 tokens + WCAG 2.1 AA & 1.4.11 contrast pairs
if (fs.existsSync(themePath)) {
  const themeClean = stripCssComments(fs.readFileSync(themePath, "utf8"));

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

  function auditThemeTokens(name, v) {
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

  function inferScheme(name, explicitScheme, tokens) {
    if (explicitScheme === "dark" || explicitScheme === "light") return explicitScheme;
    if (/-dark$/i.test(name)) return "dark";
    if (/-light$/i.test(name)) return "light";
    if (tokens && typeof tokens["--color-base-100"] === "string") {
      try {
        return lum(parseHexStrict(tokens["--color-base-100"], "--color-base-100")) >= 0.5 ? "light" : "dark";
      } catch {
        return null;
      }
    }
    return null;
  }

  if (themeMode === "dual") {
    const themeBlocks = extractTopLevelBlock(themeClean, /\[data-theme="([a-zA-Z0-9_-]+)"\]\s*\{/g);
    const seenThemes = new Set();
    const darkThemes = [];
    const lightThemes = [];
    const themeTokens = {};
    const themeSchemes = {};

    // Merge declarations across split [data-theme="..."] blocks sharing the same theme name
    for (const { name, body } of themeBlocks) {
      seenThemes.add(name);
      if (!themeTokens[name]) themeTokens[name] = {};
      const schemeMatch = body.match(/color-scheme\s*:\s*(dark|light)\s*;/i);
      if (schemeMatch) {
        themeSchemes[name] = schemeMatch[1].toLowerCase();
      }
      for (const vm of body.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)) {
        themeTokens[name][vm[1]] = vm[2].trim();
      }
    }

    for (const name of seenThemes) {
      const scheme = themeSchemes[name]
        ?? (/-dark$/i.test(name) ? "dark" : /-light$/i.test(name) ? "light" : null);
      if (scheme === "dark") darkThemes.push(name);
      else if (scheme === "light") lightThemes.push(name);

      auditThemeTokens(name, themeTokens[name]);
    }

    const missingBundled = !themeCssOverride && (!seenThemes.has("obsidian-dark") || !seenThemes.has("obsidian-light"));
    const missingPair = darkThemes.length === 0 || lightThemes.length === 0;
    if (missingBundled) {
      fail(`Expected both obsidian-dark and obsidian-light themes, found: ${[...seenThemes].join(", ") || "none"}`);
    } else if (missingPair) {
      fail(
        `Expected at least one dark and one light [data-theme="..."] block (via color-scheme or -dark/-light name), found: ${[...seenThemes].join(", ") || "none"}`
      );
    } else {
      const primaryLight = !themeCssOverride ? "obsidian-light" : lightThemes[0];
      const lightMediaBlocks = extractTopLevelBlock(themeClean, /@media\s*\(\s*(prefers-color-scheme:\s*light)\s*\)\s*\{/g);
      if (lightMediaBlocks.length === 0) {
        fail(`Missing @media (prefers-color-scheme: light) no-JS fallback block in ${themeLabel}`);
      } else {
        const mediaTokens = {};
        let rootFallbackBlocks = 0;
        for (const mb of lightMediaBlocks) {
          const nestedRootBlocks = extractTopLevelBlock(mb.body, /(:root\s*:not\(\s*\[data-theme\]\s*\))\s*\{/g);
          for (const nb of nestedRootBlocks) {
            rootFallbackBlocks++;
            for (const vm of nb.body.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)) {
              mediaTokens[vm[1]] = vm[2].trim();
            }
          }
        }
        if (rootFallbackBlocks === 0) {
          fail(`Missing :root:not([data-theme]) selector inside @media (prefers-color-scheme: light) in ${themeLabel}`);
        } else {
          for (const [k, val] of Object.entries(themeTokens[primaryLight])) {
            if (mediaTokens[k] !== val) {
              fail(`@media (prefers-color-scheme: light) token drift on ${k}: "${mediaTokens[k] ?? "missing"}" vs "${val}"`);
            }
          }
        }
      }
      if (failures === contrastFailuresBefore) {
        const pairNames = `${darkThemes[0]} + ${primaryLight}`;
        pass(`Web Axis 3 theme audit (${pairNames}): 28 DaisyUI v5 tokens, no-JS fallback & WCAG 2.1 AA + 1.4.11 (${contrastChecks} pairs across dark + light)`);
      }
    }
  } else {
    // Single-mode (light or dark) Web Axis 3 custom theme verification
    const rules = extractTopLevelRules(themeClean);
    const seenThemes = new Set();
    const themeTokens = {};
    const themeSchemes = {};
    const rootTokens = {};
    const plainRootTokens = {};
    let rootScheme = null;
    let hasRootSelector = false;

    for (const { selectors, body } of rules) {
      const schemeMatch = body.match(/color-scheme\s*:\s*(dark|light)\s*;/i);
      const declScheme = schemeMatch ? schemeMatch[1].toLowerCase() : null;
      const decls = [];
      for (const vm of body.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)) {
        decls.push([vm[1], vm[2].trim()]);
      }

      for (const sel of selectors) {
        if (/^:root(?:\s*:not\(\s*\[data-theme\]\s*\))?$/i.test(sel)) {
          hasRootSelector = true;
          if (declScheme) rootScheme = declScheme;
          const isPlainRoot = /^:root$/i.test(sel);
          for (const [k, val] of decls) {
            rootTokens[k] = val;
            if (isPlainRoot) plainRootTokens[k] = val;
          }
        }
        const dtMatch = sel.match(/^(?:(?::root|html))?\s*\[data-theme="([a-zA-Z0-9_-]+)"\]$/i);
        if (dtMatch) {
          const name = dtMatch[1];
          seenThemes.add(name);
          if (!themeTokens[name]) themeTokens[name] = {};
          if (declScheme) themeSchemes[name] = declScheme;
          for (const [k, val] of decls) {
            themeTokens[name][k] = val;
          }
        }
      }
    }

    const effectiveTokens = {};
    if (seenThemes.size === 0 && hasRootSelector) {
      seenThemes.add(":root");
      effectiveTokens[":root"] = { ...rootTokens };
      if (rootScheme) themeSchemes[":root"] = rootScheme;
    } else {
      for (const name of seenThemes) {
        effectiveTokens[name] = { ...plainRootTokens, ...themeTokens[name] };
      }
    }

    const matchingThemes = [];
    for (const name of seenThemes) {
      const scheme = inferScheme(name, themeSchemes[name], effectiveTokens[name]);
      if (scheme === themeMode) {
        matchingThemes.push(name);
      }
    }

    if (matchingThemes.length === 0) {
      fail(
        `Expected at least one ${themeMode} theme block (via color-scheme: ${themeMode}, -${themeMode} name, or --color-base-100 luminance) in ${themeLabel}, found: ${[...seenThemes].join(", ") || "none"}`
      );
    } else {
      for (const name of matchingThemes) {
        auditThemeTokens(name, effectiveTokens[name]);
      }

      const primaryTarget = matchingThemes[0];
      if (primaryTarget !== ":root") {
        if (!hasRootSelector) {
          fail(
            `Missing :root no-JS fallback block in ${themeLabel} (define theme tokens on :root or :root, [data-theme="${primaryTarget}"])`
          );
        } else {
          for (const [k, val] of Object.entries(effectiveTokens[primaryTarget])) {
            if (rootTokens[k] !== val) {
              fail(`:root no-JS fallback token drift on ${k}: "${rootTokens[k] ?? "missing"}" vs "${val}"`);
            }
          }
        }
      }

      if (failures === contrastFailuresBefore) {
        pass(
          `Web Axis 3 theme audit (${primaryTarget}, single-mode ${themeMode}): 28 DaisyUI v5 tokens, :root no-JS fallback & WCAG 2.1 AA + 1.4.11 (${contrastChecks} pairs)`
        );
      }
    }
  }
}

if (failures > 0) {
  console.error(`\nverify: FAILED (${failures} issue(s))`);
  process.exitCode = 1;
} else {
  console.log("\nverify: ALL CHECKS PASSED");
}
