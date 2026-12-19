#!/usr/bin/env node
// Distribute Riftspec Agent Framework directly into selected AI coding app directories in each tool's native format:
//   - kiro          (~/.kiro)            -> steering/riftspec.md, agents/riftspec-*.json, skills/riftspec-*/, hooks/riftspec-*.json
//   - pi            (~/.pi/agent)        -> AGENTS.md (managed block), agents/riftspec-*.md, skills/riftspec-*/
//   - claude        (~/.claude)          -> CLAUDE.md (managed block), agents/riftspec-*.md, skills/riftspec-*/
//   - qwen          (~/.qwen)            -> QWEN.md (managed block), agents/riftspec-*.md, skills/riftspec-*/
//   - gemini        (~/.gemini)          -> GEMINI.md (managed block), config/skills/riftspec-*/
//   - codex         (~/.codex)           -> AGENTS.md (managed block), skills/riftspec-*/
//   - opencode      (~/.config/opencode) -> AGENTS.md (managed block), agents/riftspec-*.md, skills/riftspec-*/
//   - agents        (~/.agents)          -> optional shared store (steering/, agents/, skills/, hooks/)
//   - plus any custom directory added via `--add <path>[:<layout>]` or key `c` in the checklist
//
// Self-Contained Per-App Deployment:
//   - Each deployed target has its skill/script paths rewritten to that target's own skills folder
//     (e.g. ~/.kiro/skills/..., ~/.pi/agent/skills/..., ~/.claude/skills/...) so no target depends on ~/.agents.
//   - Root instruction files (AGENTS.md, CLAUDE.md, QWEN.md, GEMINI.md) use a non-destructive
//     `<!-- RIFTSPEC:START --> ... <!-- RIFTSPEC:END -->` block appended at the bottom so existing user content above is preserved.
//   - Saved target selection and custom directories live in `~/.agents/.riftspec-targets.json`.

import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import readline from "node:readline";
import { execFileSync } from "node:child_process";

const MANIFEST_NAME = ".riftspec-manifest.json";
const TARGETS_CONFIG_NAME = ".riftspec-targets.json";
const BLOCK_START = "<!-- RIFTSPEC:START -->";
const BLOCK_END = "<!-- RIFTSPEC:END -->";

const argv = process.argv.slice(2);
const flag = (n) => argv.includes(n);
const arg = (n, d) => {
  const i = argv.indexOf(n);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : d;
};
const argsAll = (n) => {
  const out = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === n && argv[i + 1] && !argv[i + 1].startsWith("--")) {
      out.push(argv[i + 1]);
      i++;
    }
  }
  return out;
};

const here = path.dirname(new URL(import.meta.url).pathname);
const source = path.resolve(arg("--source", path.dirname(here)));
const home = path.resolve(arg("--home", os.homedir()));
const helpFlag = flag("--help") || flag("-h");
const versionFlag = flag("--version") || flag("-v");
const dryRun = flag("--dry-run");
const checkOnly = flag("--check");
const yesFlag = flag("--yes") || flag("-y");
const targetsFlag = arg("--targets", null);
const addSpecs = argsAll("--add");
const removeSpecs = [...argsAll("--remove"), ...argsAll("--uninstall")];

function getSourceVersion() {
  try {
    return JSON.parse(fs.readFileSync(path.join(source, "package.json"), "utf8")).version || "0.1.0";
  } catch {
    return "0.1.0";
  }
}

function printHelp() {
  const version = getSourceVersion();
  console.log(`Riftspec Agent Framework — distribute.mjs (v${version})

Deploy Riftspec rules, specialist subagents, skills, and hooks into each
supported AI coding harness in its native layout.

Usage:
  node scripts/distribute.mjs [options]

Options:
  --yes, -y                       Deploy non-interactively using detected or saved targets
  --dry-run                       Preview planned changes non-interactively (zero file writes)
  --check                         Verify deployed harnesses match manifest and pass lint
  --targets <list>                Comma-separated targets (kiro,pi,claude,qwen,gemini,codex,opencode,agents-global)
  --add <dir>[:<layout>]          Add and deploy to a custom directory (repeatable)
  --remove, --uninstall <target>  Uninstall Riftspec files from a target name or directory (repeatable)
  --source <dir>                  Override framework repository root
  --home <dir>                    Override home directory (defaults to os.homedir())
  --version, -v                   Print framework version and exit
  --help, -h                      Show this help message and exit

Supported targets (auto-detected on first run when installed):
  kiro (~/.kiro), pi (~/.pi/agent), claude (~/.claude), qwen (~/.qwen),
  gemini (~/.gemini), codex (~/.codex), opencode (~/.config/opencode),
  agents-global (~/.agents, optional shared store)

Examples:
  node scripts/distribute.mjs                         # Interactive target checklist
  node scripts/distribute.mjs --dry-run               # Non-interactive preview of detected targets
  node scripts/distribute.mjs --yes                   # Non-interactive deploy
  node scripts/distribute.mjs --yes --targets claude,gemini
  node scripts/distribute.mjs --check                 # Verify zero drift
  node scripts/distribute.mjs --add ~/.config/my-agent
  node scripts/distribute.mjs --uninstall codex`);
}

if (helpFlag) {
  printHelp();
  process.exit(0);
}

if (versionFlag) {
  console.log(getSourceVersion());
  process.exit(0);
}

const shaBuf = (buf) => crypto.createHash("sha256").update(buf).digest("hex");
const shaFile = (p) => shaBuf(fs.readFileSync(p));

function expandHome(p) {
  if (!p) return p;
  if (p === "~") return home;
  if (p.startsWith("~/") || p.startsWith("~\\")) return path.join(home, p.slice(2));
  return p;
}

function prettyPath(absPath) {
  const rel = path.relative(home, absPath);
  if (rel && !rel.startsWith("..") && !path.isAbsolute(rel)) {
    return `~/${rel.split(path.sep).join("/")}`;
  }
  return absPath.split(path.sep).join("/");
}

function getSourceEmbeddedMeta() {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(source, "package.json"), "utf8"));
    return { version: pkg.version, embedded: pkg.embedded };
  } catch {
    return { version: getSourceVersion() };
  }
}

function syncEmbeddedRiftspecBlueprints() {
  const defaultUpstream = path.resolve(source, "..", "riftspec-blueprints", "skills", "riftspec-blueprints");
  const upstream = process.env.RIFTSPEC_BP_SOURCE || defaultUpstream;
  const syncScript = path.join(source, "scripts", "sync-skill.mjs");
  if (!fs.existsSync(path.join(upstream, "SKILL.md")) || !fs.existsSync(syncScript)) return true;
  const targetDir = path.join(source, "skills");
  try {
    execFileSync(process.execPath, [syncScript, upstream, "--target", targetDir, "--check"], { stdio: "pipe" });
    return true;
  } catch {
    if (checkOnly || dryRun) {
      try {
        execFileSync(process.execPath, [syncScript, upstream, "--target", targetDir, "--check"], { stdio: "inherit" });
      } catch {
        // print diff output
      }
      return false;
    }
    try {
      execFileSync(process.execPath, [syncScript, upstream, "--target", targetDir], { stdio: "inherit" });
      return true;
    } catch {
      return false;
    }
  }
}

function runSyncAgents() {
  const syncScript = path.join(source, "scripts", "sync-agents.mjs");
  if (!fs.existsSync(syncScript)) return true;
  try {
    execFileSync(
      process.execPath,
      checkOnly || dryRun ? [syncScript, "--check"] : [syncScript],
      { stdio: "inherit" }
    );
    return true;
  } catch {
    return false;
  }
}

function runSteeringLint() {
  const lint = path.join(source, "skills", "riftspec-lifecycle", "scripts", "steering-lint.mjs");
  if (!fs.existsSync(lint)) return true;
  try {
    execFileSync(
      process.execPath,
      [lint, "--steering-dir", path.join(source, "templates"), "--skills-dir", path.join(source, "skills")],
      { stdio: "inherit" }
    );
    return true;
  } catch {
    return false;
  }
}

function walk(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(abs));
    else if (entry.isFile()) out.push(abs);
  }
  return out.sort();
}

function removeEmptyParents(filePath, stopDir) {
  let dir = path.dirname(filePath);
  const stop = path.resolve(stopDir);
  while (dir.startsWith(stop) && dir !== stop) {
    if (!fs.existsSync(dir)) {
      dir = path.dirname(dir);
      continue;
    }
    try {
      if (fs.lstatSync(dir).isSymbolicLink()) break;
      if (fs.readdirSync(dir).length === 0) {
        fs.rmdirSync(dir);
        dir = path.dirname(dir);
      } else {
        break;
      }
    } catch {
      break;
    }
  }
}

function parseMarkdownAgent(mdPath) {
  const raw = fs.readFileSync(mdPath, "utf8");
  const match = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) return { name: path.basename(mdPath, ".md"), description: "", prompt: raw.trim() };
  const fm = match[1];
  const body = match[2].trim();
  const name = (fm.match(/^name:\s*"?([^"\n]+)"?/m) || [])[1] || path.basename(mdPath, ".md");
  const description = (fm.match(/^description:\s*"?(.+?)"?$/m) || [])[1] || "";
  return { name, description, prompt: body };
}

function rewriteSkillsPathBuffer(buf, relPath, targetSkillsPrefix) {
  if (!/\.(md|json|mjs|criteria)$/.test(relPath)) return buf;
  const text = buf.toString("utf8");
  const next = text
    .replaceAll("~/.agents/skills/", `${targetSkillsPrefix}/`)
    .replaceAll("~/.kiro/skills/", `${targetSkillsPrefix}/`);
  return next === text ? buf : Buffer.from(next, "utf8");
}

function compileKiroAgentJson(mdPath, kiroTemplateJsonPath, targetSkillsPrefix) {
  const { name, description, prompt } = parseMarkdownAgent(mdPath);
  const base = fs.existsSync(kiroTemplateJsonPath)
    ? JSON.parse(fs.readFileSync(kiroTemplateJsonPath, "utf8"))
    : { name, description, prompt, tools: ["read", "grep", "glob", "write", "shell"], resources: [], model: "auto" };
  base.name = name;
  if (description) base.description = description;
  base.prompt = prompt;
  const rawBuf = Buffer.from(JSON.stringify(base, null, 2) + "\n", "utf8");
  return rewriteSkillsPathBuffer(rawBuf, `${name}.json`, targetSkillsPrefix);
}

function findBlockSpan(text) {
  const startIdx = text.indexOf(BLOCK_START);
  const endIdx = text.indexOf(BLOCK_END);
  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    return { startIdx, endIdx, endLen: BLOCK_END.length };
  }
  return null;
}

function buildManagedRootDoc(targetFilePath, bodyText, targetSkillsPrefix) {
  const rewrittenBody = bodyText
    .trim()
    .replaceAll("~/.agents/skills/", `${targetSkillsPrefix}/`)
    .replaceAll("~/.kiro/skills/", `${targetSkillsPrefix}/`);
  const managedBlock = `${BLOCK_START}\n${rewrittenBody}\n${BLOCK_END}\n`;

  if (!fs.existsSync(targetFilePath)) {
    return Buffer.from(managedBlock, "utf8");
  }

  const existing = fs.readFileSync(targetFilePath, "utf8");
  const span = findBlockSpan(existing);
  if (!span && existing.includes("# Global Agent Guidance (`~/.agents/AGENTS.md`)")) {
    return Buffer.from(managedBlock, "utf8");
  }

  if (span) {
    const before = existing.slice(0, span.startIdx).replace(/\s*$/, "");
    const after = existing.slice(span.endIdx + span.endLen).replace(/^\s*/, "");
    const parts = [];
    if (before) parts.push(before);
    parts.push(managedBlock.trimEnd());
    if (after) parts.push(after);
    return Buffer.from(parts.join("\n\n") + "\n", "utf8");
  }

  const trimmed = existing.replace(/\s*$/, "");
  if (!trimmed) return Buffer.from(managedBlock, "utf8");
  return Buffer.from(`${trimmed}\n\n${managedBlock}`, "utf8");
}

function stripManagedRootDoc(targetFilePath) {
  if (!fs.existsSync(targetFilePath)) return;
  const existing = fs.readFileSync(targetFilePath, "utf8");
  const span = findBlockSpan(existing);
  if (span) {
    const before = existing.slice(0, span.startIdx).replace(/\s*$/, "");
    const after = existing.slice(span.endIdx + span.endLen).replace(/^\s*/, "");
    const remaining = [before, after].filter(Boolean).join("\n\n").trim();
    if (!remaining) {
      fs.rmSync(targetFilePath, { force: true });
    } else {
      fs.writeFileSync(targetFilePath, remaining + "\n", "utf8");
    }
    return;
  }
  // Fallback if the managed root doc contains no block markers
  fs.rmSync(targetFilePath, { force: true });
}

function readManifest(harnessRoot) {
  const p = path.join(harnessRoot, MANIFEST_NAME);
  if (fs.existsSync(p)) {
    try {
      return JSON.parse(fs.readFileSync(p, "utf8"));
    } catch {
      // ignore corrupt manifest
    }
  }
  return null;
}

function layoutSpec(layout) {
  switch (layout) {
    case "kiro":
      return { layout: "kiro", rootDoc: null, skillSubdir: "skills", agentSubdir: "agents", steeringSubdir: "steering", hookSubdir: "hooks" };
    case "claude":
      return { layout: "claude", rootDoc: "CLAUDE.md", skillSubdir: "skills", agentSubdir: "agents" };
    case "qwen":
      return { layout: "qwen", rootDoc: "QWEN.md", skillSubdir: "skills", agentSubdir: "agents" };
    case "gemini":
      return { layout: "gemini", rootDoc: "GEMINI.md", skillSubdir: path.join("config", "skills") };
    case "pi":
    case "opencode":
      return { layout, rootDoc: "AGENTS.md", skillSubdir: "skills", agentSubdir: "agents" };
    case "codex":
      return { layout: "codex", rootDoc: "AGENTS.md", skillSubdir: "skills" };
    case "agents":
    case "agents-global":
    default:
      return { layout: "agents-global", rootDoc: null, skillSubdir: "skills", agentSubdir: "agents", steeringSubdir: "steering", hookSubdir: "hooks" };
  }
}

function inferLayoutFromDir(absDir, explicitLayout) {
  if (explicitLayout) return explicitLayout;
  const base = path.basename(absDir).toLowerCase();
  const full = absDir.toLowerCase();
  if (base.includes("kiro")) return "kiro";
  if (base.includes("claude")) return "claude";
  if (base.includes("qwen")) return "qwen";
  if (base.includes("gemini")) return "gemini";
  if (full.includes("/.pi/") || base === "pi") return "pi";
  if (base.includes("codex")) return "codex";
  if (base.includes("opencode")) return "opencode";
  if (base === ".agents" || base === "agents") return "agents-global";
  return "pi"; // Default for custom project/app folders: AGENTS.md (managed block) + agents/ + skills/
}

function loadTargetsConfig() {
  const cfgPath = path.join(home, ".agents", TARGETS_CONFIG_NAME);
  if (fs.existsSync(cfgPath)) {
    try {
      return JSON.parse(fs.readFileSync(cfgPath, "utf8"));
    } catch {
      // ignore corrupt config
    }
  }
  return { selected: null, custom: [] };
}

function saveTargetsConfig(selectedNames, customList) {
  const cfgDir = path.join(home, ".agents");
  fs.mkdirSync(cfgDir, { recursive: true });
  const cfgPath = path.join(cfgDir, TARGETS_CONFIG_NAME);
  const data = {
    updatedAt: new Date().toISOString(),
    selected: selectedNames,
    custom: customList.map((c) => ({ name: c.name, root: c.root, layout: c.layout })),
  };
  if (savedConfig && savedConfig.extraTools && typeof savedConfig.extraTools === "object") {
    data.extraTools = savedConfig.extraTools;
  }
  fs.writeFileSync(cfgPath, JSON.stringify(data, null, 2) + "\n", "utf8");
}

function getExtraToolsForAgent(extraToolsMap, agentName) {
  if (!extraToolsMap || typeof extraToolsMap !== "object") return [];
  const out = [];
  for (const key of [agentName, "*"]) {
    const list = extraToolsMap[key];
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      if (typeof item === "string" && item.trim() && !out.includes(item.trim())) {
        out.push(item.trim());
      }
    }
  }
  return out;
}

function applyExtraToolsBuffer(buf, normRel, agentSubdir, extraToolsMap) {
  if (!agentSubdir || !extraToolsMap) return buf;
  const prefix = agentSubdir.split(path.sep).join("/") + "/";
  if (!normRel.startsWith(prefix)) return buf;
  const base = path.basename(normRel);
  if (!base.endsWith(".json") && !base.endsWith(".md")) return buf;
  const agentName = base.replace(/\.(json|md)$/, "");
  const extras = getExtraToolsForAgent(extraToolsMap, agentName);
  if (extras.length === 0) return buf;

  if (base.endsWith(".json")) {
    try {
      const obj = JSON.parse(buf.toString("utf8"));
      if (!Array.isArray(obj.tools)) obj.tools = [];
      for (const tool of extras) {
        if (!obj.tools.includes(tool)) obj.tools.push(tool);
      }
      return Buffer.from(JSON.stringify(obj, null, 2) + "\n", "utf8");
    } catch {
      return buf;
    }
  }

  const formatYamlTool = (item) => (/[^A-Za-z0-9_.-]/.test(item) ? JSON.stringify(item) : item);
  const text = buf.toString("utf8");
  const fmMatch = text.match(/^---\n([\s\S]*?)\n---/);
  if (!fmMatch) return buf;
  let fm = fmMatch[1];
  const yamlListMatch = fm.match(/^tools:\n((?:  - .+\n?)+)/m);
  if (yamlListMatch) {
    const existing = yamlListMatch[1]
      .split("\n")
      .map((l) => l.replace(/^\s*-\s*/, "").trim().replace(/^["']|["']$/g, ""))
      .filter(Boolean);
    const add = extras.filter((x) => !existing.includes(x));
    if (add.length === 0) return buf;
    const hadTrailingNewline = yamlListMatch[0].endsWith("\n");
    const block =
      yamlListMatch[0].replace(/\n?$/, "\n") +
      add.map((x) => `  - ${formatYamlTool(x)}`).join("\n") +
      (hadTrailingNewline ? "\n" : "");
    fm = fm.replace(yamlListMatch[0], () => block);
  } else {
    const inlineMatch = fm.match(/^tools:\s*(.+)$/m);
    if (!inlineMatch) return buf;
    const existing = inlineMatch[1].split(",").map((s) => s.trim()).filter(Boolean);
    const add = extras.filter((x) => !existing.includes(x));
    if (add.length === 0) return buf;
    const nextLine = `tools: ${[...existing, ...add].join(", ")}`;
    fm = fm.replace(inlineMatch[0], () => nextLine);
  }
  const updated = `---\n${fm}\n---` + text.slice(fmMatch[0].length);
  return Buffer.from(updated, "utf8");
}

function parseAddSpec(spec) {
  let rawPath = spec;
  let explicitLayout = null;
  const colonIdx = spec.lastIndexOf(":");
  if (colonIdx > 1) {
    const maybeLayout = spec.slice(colonIdx + 1);
    if (["agents", "agents-global", "kiro", "pi", "claude", "qwen", "gemini", "codex", "opencode"].includes(maybeLayout)) {
      rawPath = spec.slice(0, colonIdx);
      explicitLayout = maybeLayout === "agents" ? "agents-global" : maybeLayout;
    }
  }
  const absRoot = path.resolve(expandHome(rawPath));
  const layout = inferLayoutFromDir(absRoot, explicitLayout);
  const rawBase = path.basename(absRoot).replace(/^\./, "") || "custom";
  return { name: rawBase, root: absRoot, ...layoutSpec(layout), isCustom: true };
}

const commonTargets = [
  { name: "kiro", root: path.join(home, ".kiro"), ...layoutSpec("kiro"), defaultSelected: true },
  { name: "pi", root: path.join(home, ".pi", "agent"), detectDir: path.join(home, ".pi"), ...layoutSpec("pi"), defaultSelected: true },
  { name: "claude", root: path.join(home, ".claude"), ...layoutSpec("claude"), defaultSelected: true },
  { name: "qwen", root: path.join(home, ".qwen"), ...layoutSpec("qwen"), defaultSelected: true },
  { name: "gemini", root: path.join(home, ".gemini"), ...layoutSpec("gemini"), defaultSelected: true },
  { name: "codex", root: path.join(home, ".codex"), ...layoutSpec("codex"), defaultSelected: true },
  { name: "opencode", root: path.join(home, ".config", "opencode"), ...layoutSpec("opencode"), defaultSelected: true },
  { name: "agents-global", root: path.join(home, ".agents"), ...layoutSpec("agents-global"), defaultSelected: false },
];

const savedConfig = loadTargetsConfig();
const customTargetsMap = new Map();
for (const c of savedConfig.custom || []) {
  if (c && c.root) {
    const abs = path.resolve(expandHome(c.root));
    customTargetsMap.set(abs, {
      name: c.name || path.basename(abs).replace(/^\./, ""),
      root: abs,
      ...layoutSpec(c.layout || inferLayoutFromDir(abs)),
      isCustom: true,
    });
  }
}

const newlyAddedRoots = new Set();
for (const spec of addSpecs) {
  const parsed = parseAddSpec(spec);
  customTargetsMap.set(parsed.root, parsed);
  newlyAddedRoots.add(parsed.root);
}

const removedSet = new Set();
for (const rem of removeSpecs) {
  const abs = path.resolve(expandHome(rem));
  removedSet.add(rem);
  removedSet.add(abs);
  if (!customTargetsMap.has(abs) && fs.existsSync(abs)) {
    const mf = readManifest(abs);
    const layout = (mf && mf.layout) || inferLayoutFromDir(abs);
    customTargetsMap.set(abs, {
      name: path.basename(abs).replace(/^\./, "") || "custom",
      root: abs,
      ...layoutSpec(layout),
      isCustom: true,
    });
  }
}

const catalog = [...commonTargets, ...customTargetsMap.values()];

function isManagedPrefix(name) {
  return name === "riftspec.md" || name.startsWith("riftspec-");
}

function computeTargetPlan(t) {
  const prevManifest = readManifest(t.root);
  const prevFiles = (prevManifest && prevManifest.files) || {};
  const deployedVersion = prevManifest ? prevManifest.version || "unknown" : null;
  const hasManifest = prevManifest !== null;
  const existsOnDisk = fs.existsSync(t.root) || Boolean(t.detectDir && fs.existsSync(t.detectDir));
  const desired = new Map();
  const targetSkillsPrefix = prettyPath(path.join(t.root, t.skillSubdir));

  const addDesired = (rel, rawBuf) => {
    const normRel = rel.split(path.sep).join("/");
    const rewrittenBuf = rewriteSkillsPathBuffer(rawBuf, normRel, targetSkillsPrefix);
    const contentBuf = applyExtraToolsBuffer(rewrittenBuf, normRel, t.agentSubdir, savedConfig.extraTools);
    desired.set(normRel, {
      tgtPath: path.join(t.root, normRel),
      contentBuf,
      sha: shaBuf(contentBuf),
    });
  };

  const addDir = (srcSubdir, tgtRelPrefix = srcSubdir, filterFn = null) => {
    const srcDir = path.join(source, srcSubdir);
    for (const abs of walk(srcDir)) {
      const subRel = path.relative(srcDir, abs);
      if (filterFn && !filterFn(subRel, abs)) continue;
      addDesired(path.join(tgtRelPrefix, subRel), fs.readFileSync(abs));
    }
  };

  const agentsTemplatePath = path.join(source, "templates", "AGENTS.md");
  const agentsTemplateText = fs.readFileSync(
    fs.existsSync(agentsTemplatePath) ? agentsTemplatePath : path.join(source, "AGENTS.md"),
    "utf8"
  );

  if (t.rootDoc) {
    const docBuf = buildManagedRootDoc(path.join(t.root, t.rootDoc), agentsTemplateText, targetSkillsPrefix);
    desired.set(t.rootDoc, {
      tgtPath: path.join(t.root, t.rootDoc),
      contentBuf: docBuf,
      sha: shaBuf(docBuf),
      isManagedRootDoc: true,
    });
  }

  if (t.layout === "agents-global") {
    addDesired("steering/riftspec.md", Buffer.from(agentsTemplateText, "utf8"));
    addDir(fs.existsSync(path.join(source, "agents", "prompts")) ? path.join("agents", "prompts") : "agents", "agents");
    addDir("skills", "skills");
    addDir("hooks", "hooks");
  } else if (t.layout === "kiro") {
    addDesired("steering/riftspec.md", Buffer.from(agentsTemplateText, "utf8"));
    for (const dir of ["skills", "hooks"]) {
      addDir(dir, dir);
    }
    const kiroAgentsDir = path.join(source, "agents", "kiro");
    if (fs.existsSync(kiroAgentsDir)) {
      addDir(path.join("agents", "kiro"), "agents");
    } else {
      const agentsDir = fs.existsSync(path.join(source, "agents", "prompts"))
        ? path.join(source, "agents", "prompts")
        : path.join(source, "agents");
      if (fs.existsSync(agentsDir)) {
        for (const mdFile of fs.readdirSync(agentsDir).filter((x) => x.endsWith(".md")).sort()) {
          const baseName = path.basename(mdFile, ".md");
          const mdPath = path.join(agentsDir, mdFile);
          const tmplPath = path.join(source, "agents-kiro", `${baseName}.json`);
          addDesired(`agents/${baseName}.json`, compileKiroAgentJson(mdPath, tmplPath, targetSkillsPrefix));
        }
      }
    }
  } else {
    // Non-Kiro harnesses deploy from their dedicated per-app folder (agents/<layout>/),
    // falling back to agents/pi/ or agents/prompts/ when a custom layout is used.
    if (t.agentSubdir) {
      const appAgentRel = fs.existsSync(path.join(source, "agents", t.layout))
        ? path.join("agents", t.layout)
        : fs.existsSync(path.join(source, "agents", "pi"))
          ? path.join("agents", "pi")
          : "agents";
      addDir(appAgentRel, t.agentSubdir);
    }
    if (t.skillSubdir) addDir("skills", t.skillSubdir);
  }

  // Detect if any target subdir is currently a symlink (e.g. ~/.pi/agent/agents -> ~/.agents/agents)
  const symlinkSubdirs = new Set();
  for (const sub of [t.skillSubdir, t.agentSubdir, t.steeringSubdir, t.hookSubdir].filter(Boolean)) {
    const p = path.join(t.root, sub);
    try {
      if (fs.lstatSync(p).isSymbolicLink()) symlinkSubdirs.add(sub.split(path.sep).join("/"));
    } catch {
      // does not exist
    }
  }
  t.symlinkSubdirs = symlinkSubdirs;

  const ops = [];
  for (const [rel, item] of desired.entries()) {
    const underSymlink = [...symlinkSubdirs].some((s) => rel === s || rel.startsWith(s + "/"));
    if (underSymlink || !fs.existsSync(item.tgtPath)) {
      ops.push({ harness: t.name, status: "NEW", rel, ...item });
    } else {
      const diskSha = shaFile(item.tgtPath);
      if (diskSha === item.sha) {
        ops.push({ harness: t.name, status: "SAME", rel, ...item });
      } else if (prevFiles[rel] && prevFiles[rel] !== diskSha) {
        ops.push({ harness: t.name, status: "DRIFTED", rel, ...item });
      } else {
        ops.push({ harness: t.name, status: "CHANGED", rel, ...item });
      }
    }
  }

  const scheduleDeleteIfAbsent = (fAbs) => {
    const rel = path.relative(t.root, fAbs).split(path.sep).join("/");
    if (!desired.has(rel) && !ops.some((o) => o.rel === rel)) {
      ops.push({ harness: t.name, status: "DELETE", rel, tgtPath: fAbs });
    }
  };

  for (const oldRel of Object.keys(prevFiles)) {
    if (!desired.has(oldRel)) {
      const oldPath = path.join(t.root, oldRel);
      if (fs.existsSync(oldPath)) scheduleDeleteIfAbsent(oldPath);
    }
  }

  if (t.skillSubdir && !symlinkSubdirs.has(t.skillSubdir.split(path.sep).join("/"))) {
    const skillRoot = path.join(t.root, t.skillSubdir);
    if (fs.existsSync(skillRoot)) {
      for (const entry of fs.readdirSync(skillRoot)) {
        if (isManagedPrefix(entry)) {
          const entryAbs = path.join(skillRoot, entry);
          const files = fs.statSync(entryAbs).isDirectory() ? walk(entryAbs) : [entryAbs];
          for (const fAbs of files) scheduleDeleteIfAbsent(fAbs);
        }
      }
    }
  }

  if (t.steeringSubdir && !symlinkSubdirs.has(t.steeringSubdir.split(path.sep).join("/"))) {
    const stRoot = path.join(t.root, t.steeringSubdir);
    if (fs.existsSync(stRoot)) {
      for (const entry of fs.readdirSync(stRoot)) {
        if (isManagedPrefix(entry)) {
          scheduleDeleteIfAbsent(path.join(stRoot, entry));
        }
      }
    }
  }

  if (t.agentSubdir && !symlinkSubdirs.has(t.agentSubdir.split(path.sep).join("/"))) {
    const agRoot = path.join(t.root, t.agentSubdir);
    if (fs.existsSync(agRoot)) {
      for (const entry of fs.readdirSync(agRoot)) {
        const base = entry.replace(/\.(md|json)$/, "");
        if (isManagedPrefix(base)) {
          scheduleDeleteIfAbsent(path.join(agRoot, entry));
        }
      }
    }
  }

  if (t.hookSubdir && !symlinkSubdirs.has(t.hookSubdir.split(path.sep).join("/"))) {
    const hkRoot = path.join(t.root, t.hookSubdir);
    if (fs.existsSync(hkRoot)) {
      for (const entry of fs.readdirSync(hkRoot)) {
        if (isManagedPrefix(entry)) {
          scheduleDeleteIfAbsent(path.join(hkRoot, entry));
        }
      }
    }
  }

  const counts = { NEW: 0, CHANGED: 0, DRIFTED: 0, DELETE: 0, SAME: 0 };
  for (const o of ops) counts[o.status] = (counts[o.status] || 0) + 1;
  const mutations = counts.NEW + counts.CHANGED + counts.DRIFTED + counts.DELETE;

  let selected = false;
  if (removedSet.has(t.name) || removedSet.has(t.root)) {
    selected = false;
  } else if (targetsFlag) {
    const wanted = new Set(targetsFlag.split(",").map((s) => s.trim()).filter(Boolean));
    selected = wanted.has(t.name) || wanted.has(t.root) || (t.name === "agents-global" && wanted.has("agents"));
  } else if (newlyAddedRoots.has(t.root)) {
    selected = true;
  } else if (Array.isArray(savedConfig.selected)) {
    selected = savedConfig.selected.includes(t.name) || savedConfig.selected.includes(t.root);
  } else if (hasManifest) {
    selected = true;
  } else {
    selected = Boolean(t.defaultSelected && existsOnDisk);
  }

  t.hasManifest = hasManifest;
  t.deployedVersion = deployedVersion;
  t.prevFiles = prevFiles;
  t.existsOnDisk = existsOnDisk;
  t.desired = desired;
  t.ops = ops;
  t.counts = counts;
  t.mutations = mutations;
  t.selected = selected;
}

if (!checkOnly) {
  if (!syncEmbeddedRiftspecBlueprints()) {
    console.error("distribute: riftspec-blueprints sync check failed; aborting");
    process.exit(1);
  }
  if (!runSyncAgents()) {
    console.error("distribute: sync-agents failed; aborting");
    process.exit(1);
  }
  if (!runSteeringLint()) {
    console.error("distribute: steering-lint failed; aborting");
    process.exit(1);
  }
}

const srcVersion = getSourceVersion();
for (const t of catalog) computeTargetPlan(t);

function formatChecklistStatus(t) {
  if (!t.selected) {
    if (t.hasManifest) {
      const managedCount = Object.keys(t.prevFiles).length;
      return `v${t.deployedVersion} -> WILL UNINSTALL (${managedCount} files)`;
    }
    if (t.existsOnDisk) return "not deployed (detected on disk)";
    return "not found on disk";
  }

  const c = t.counts;
  const parts = [];
  if (c.NEW) parts.push(`${c.NEW} new`);
  if (c.CHANGED) parts.push(`${c.CHANGED} changed`);
  if (c.DRIFTED) parts.push(`${c.DRIFTED} drifted`);
  if (c.DELETE) parts.push(`${c.DELETE} delete`);

  if (!t.hasManifest) {
    return `NEW DEPLOY -> v${srcVersion} (${parts.join(", ") || `${t.desired.size} files`})`;
  }
  const verLabel =
    t.deployedVersion !== srcVersion ? `v${t.deployedVersion} -> v${srcVersion}` : `v${t.deployedVersion}`;
  if (t.mutations === 0 && t.deployedVersion === srcVersion) {
    return `${verLabel} · up to date (${c.SAME} files)`;
  }
  return `${verLabel} · UPDATE: ${parts.join(", ") || "version metadata"}`;
}

async function runInteractiveChecklist(items) {
  return new Promise((resolvePromise) => {
    let cursor = 0;
    let promptCustom = false;
    let customInput = "";
    const stdin = process.stdin;
    const stdout = process.stdout;
    let lastLines = 0;

    const render = () => {
      if (lastLines > 0) {
        stdout.write(`\x1b[${lastLines}A\x1b[0J`);
      }
      const lines = [];
      lines.push(`Riftspec Agent Framework v${srcVersion}`);
      lines.push(`Select targets (↑/↓ move, Space toggle, c add custom dir, a all-detected, n none, Enter confirm, q quit):`);
      lines.push(`Tip: pass --add <dir>[:layout] or press 'c' to add a custom directory (e.g. ~/.config/my-agent)`);
      lines.push(``);
      for (let i = 0; i < items.length; i++) {
        const t = items[i];
        const pointer = !promptCustom && i === cursor ? ">" : " ";
        const box = t.selected ? "[x]" : "[ ]";
        const nameCol = `${i + 1}. ${t.name}`.padEnd(17);
        const pathCol = prettyPath(t.root).padEnd(22);
        const statusCol = formatChecklistStatus(t);
        lines.push(`${pointer} ${box} ${nameCol} ${pathCol} ${statusCol}`);
      }
      if (promptCustom) {
        lines.push(``);
        lines.push(`Add custom directory (path[:layout], Enter to add, Esc to cancel): ${customInput}`);
      }
      stdout.write(lines.join("\n") + "\n");
      lastLines = lines.length;
    };

    readline.emitKeypressEvents(stdin);
    const wasRaw = stdin.isRaw;
    if (stdin.setRawMode) stdin.setRawMode(true);
    stdin.resume();
    render();

    const cleanup = () => {
      stdin.removeListener("keypress", onKey);
      if (stdin.setRawMode) stdin.setRawMode(Boolean(wasRaw));
      stdin.pause();
    };

    const onKey = (str, key) => {
      if (!key) return;
      if (promptCustom) {
        if (key.ctrl && key.name === "c") {
          cleanup();
          stdout.write("\ndistribute: cancelled\n");
          process.exit(0);
        }
        if (key.name === "escape") {
          promptCustom = false;
          customInput = "";
          render();
          return;
        }
        if (key.name === "return" || key.name === "enter") {
          const spec = customInput.trim();
          promptCustom = false;
          customInput = "";
          if (spec) {
            const parsed = parseAddSpec(spec);
            computeTargetPlan(parsed);
            parsed.selected = true;
            customTargetsMap.set(parsed.root, parsed);
            const existingIdx = items.findIndex((x) => x.root === parsed.root);
            if (existingIdx >= 0) {
              items[existingIdx] = parsed;
              cursor = existingIdx;
            } else {
              items.push(parsed);
              cursor = items.length - 1;
            }
          }
          render();
          return;
        }
        if (key.name === "backspace") {
          customInput = customInput.slice(0, -1);
          render();
          return;
        }
        if (str && !key.ctrl && !key.meta && str.length === 1 && str >= " ") {
          customInput += str;
          render();
        }
        return;
      }

      if ((key.ctrl && key.name === "c") || key.name === "q" || key.name === "escape") {
        cleanup();
        stdout.write("\ndistribute: cancelled\n");
        process.exit(0);
      }
      if (key.name === "return" || key.name === "enter") {
        cleanup();
        stdout.write("\n");
        resolvePromise();
        return;
      }
      if (str === "c" || str === "+") {
        promptCustom = true;
        customInput = "";
        render();
      } else if (key.name === "up" || key.name === "k") {
        cursor = (cursor - 1 + items.length) % items.length;
        render();
      } else if (key.name === "down" || key.name === "j") {
        cursor = (cursor + 1) % items.length;
        render();
      } else if (key.name === "space") {
        items[cursor].selected = !items[cursor].selected;
        render();
      } else if (str === "a") {
        for (const t of items) {
          if (t.existsOnDisk || t.hasManifest || t.isCustom) t.selected = true;
        }
        render();
      } else if (str === "n") {
        for (const t of items) t.selected = false;
        render();
      } else if (str >= "1" && str <= "9") {
        const idx = Number(str) - 1;
        if (idx < items.length) {
          cursor = idx;
          items[idx].selected = !items[idx].selected;
          render();
        }
      }
    };

    stdin.on("keypress", onKey);
  });
}

const shouldPrompt =
  !checkOnly &&
  !dryRun &&
  !yesFlag &&
  !targetsFlag &&
  process.stdin.isTTY &&
  process.stdout.isTTY;

if (shouldPrompt) {
  await runInteractiveChecklist(catalog);
}

const activeTargets = catalog.filter((t) => t.selected);
const uninstallTargets = catalog.filter((t) => !t.selected && t.hasManifest);

console.log(`Source: ${source} (v${srcVersion})`);
console.log(
  `Active targets: ${activeTargets.map((t) => `${t.name} (${prettyPath(t.root)})`).join(", ") || "none"}\n`
);

let totalMutations = 0;
for (const t of activeTargets) {
  const c = t.counts;
  totalMutations += t.mutations;
  const verNote = t.deployedVersion ? ` [deployed: v${t.deployedVersion}]` : " [new]";
  console.log(
    `[${t.name}] ${t.root}${verNote}: ${c.NEW} NEW, ${c.CHANGED} CHANGED, ${c.DRIFTED} DRIFTED, ${c.DELETE} DELETE, ${c.SAME} SAME`
  );
  for (const o of t.ops.filter((x) => x.status !== "SAME")) {
    console.log(`  ${o.status.padEnd(7)} ${o.rel}`);
  }
}

for (const t of uninstallTargets) {
  const filesToRemove = Object.keys(t.prevFiles).filter((rel) => fs.existsSync(path.join(t.root, rel)));
  totalMutations += filesToRemove.length + 1;
  console.log(`[${t.name}] ${t.root} [deployed: v${t.deployedVersion}]: UNINSTALL (${filesToRemove.length} managed file(s))`);
}

if (checkOnly) {
  const bpOk = syncEmbeddedRiftspecBlueprints();
  const agentsOk = runSyncAgents();
  const lintOk = runSteeringLint();
  if (totalMutations > 0 || !lintOk || !bpOk || !agentsOk) {
    console.log(
      `\ncheck: ${totalMutations} file(s) out of sync${!lintOk ? " (and steering-lint failed)" : ""}${!bpOk ? " (and riftspec-blueprints out of sync)" : ""}${!agentsOk ? " (and agents/<app>/ out of sync)" : ""}`
    );
    process.exitCode = 1;
  } else {
    console.log("\ncheck: all selected harnesses match manifest and lint passed");
  }
} else if (dryRun) {
  console.log("\ndry-run: no files written or deleted");
} else {
  const pkgMeta = getSourceEmbeddedMeta();
  for (const t of activeTargets) {
    for (const sub of t.symlinkSubdirs || []) {
      const symPath = path.join(t.root, sub);
      try {
        if (fs.lstatSync(symPath).isSymbolicLink()) fs.unlinkSync(symPath);
      } catch {
        // ignore
      }
    }
    for (const o of t.ops) {
      if (o.status === "NEW" || o.status === "CHANGED" || o.status === "DRIFTED") {
        fs.mkdirSync(path.dirname(o.tgtPath), { recursive: true });
        fs.writeFileSync(o.tgtPath, o.contentBuf);
      } else if (o.status === "DELETE") {
        if (o.rel === t.rootDoc) {
          stripManagedRootDoc(o.tgtPath);
        } else {
          fs.rmSync(o.tgtPath, { force: true });
          removeEmptyParents(o.tgtPath, t.root);
        }
      }
    }
    const manifestObj = {
      managedBy: "riftspec-agent-framework",
      ...pkgMeta,
      source,
      layout: t.layout,
      updatedAt: new Date().toISOString(),
      files: Object.fromEntries([...t.desired.entries()].map(([rel, item]) => [rel, item.sha])),
    };
    fs.mkdirSync(t.root, { recursive: true });
    fs.writeFileSync(path.join(t.root, MANIFEST_NAME), JSON.stringify(manifestObj, null, 2) + "\n", "utf8");

    // For Qwen Code, if settings.json overrides context.fileName (e.g. "AGENTS.md"), ensure "QWEN.md" is also included
    // so Qwen loads both global ~/.qwen/QWEN.md and project-level AGENTS.md files.
    if (t.layout === "qwen") {
      const qwenSettingsPath = path.join(t.root, "settings.json");
      if (fs.existsSync(qwenSettingsPath)) {
        try {
          const cfg = JSON.parse(fs.readFileSync(qwenSettingsPath, "utf8"));
          const fn = cfg?.context?.fileName;
          if (typeof fn === "string" && fn !== "QWEN.md") {
            cfg.context.fileName = ["QWEN.md", fn];
            fs.writeFileSync(qwenSettingsPath, JSON.stringify(cfg, null, 2) + "\n", "utf8");
          } else if (Array.isArray(fn) && !fn.includes("QWEN.md")) {
            cfg.context.fileName = ["QWEN.md", ...fn];
            fs.writeFileSync(qwenSettingsPath, JSON.stringify(cfg, null, 2) + "\n", "utf8");
          }
        } catch {
          // leave malformed settings.json untouched
        }
      }
    }
  }

  for (const t of uninstallTargets) {
    for (const rel of Object.keys(t.prevFiles)) {
      const p = path.join(t.root, rel);
      if (t.rootDoc && rel === t.rootDoc) {
        stripManagedRootDoc(p);
      } else if (fs.existsSync(p)) {
        fs.rmSync(p, { force: true });
        removeEmptyParents(p, t.root);
      }
    }
    const mfPath = path.join(t.root, MANIFEST_NAME);
    if (fs.existsSync(mfPath)) fs.rmSync(mfPath, { force: true });
  }

  const remainingCustom = [...customTargetsMap.values()].filter((c) => !removedSet.has(c.name) && !removedSet.has(c.root));
  saveTargetsConfig(
    activeTargets.map((t) => (t.isCustom ? t.root : t.name)),
    remainingCustom
  );

  console.log(
    `\ndistribute: applied ${totalMutations} change(s) across ${activeTargets.length} active harness(es)` +
      (uninstallTargets.length ? ` and uninstalled ${uninstallTargets.length} harness(es)` : "")
  );
  if (activeTargets.length > 0) {
    console.log(`\nNext step — paste into your coding agent (in any repo):`);
    console.log(
      `  Existing repo: "Run Riftspec EXTRACT on this repo to draft a cited Intent Extraction Brief and ask me the first triage question."`
    );
    console.log(
      `  New / feature: "Start a Riftspec Blueprint in docs/blueprints/ (or plan <feature> in _internal/plans/) and ask me one focused question at a time."`
    );
  }
  console.log(
    `tip: verify anytime with --check, or add a custom directory with --add <dir>[:layout]`
  );
}
