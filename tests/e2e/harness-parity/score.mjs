#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * Deterministic multi-harness parity grader for QuickBay Auto Service (E2E Suite 10).
 * Zero external npm dependencies; array-based subprocess invocation (no shell).
 *
 * Tracks:
 *   --track build    Verify Track A forward build (files, syntax, hygiene, WCAG, self-gate, optional --browser)
 *   --track extract  Verify Track B reverse extract brief (extract-lint + on-disk file/line citations)
 *   --track summary  Aggregate build + extract JSON reports into combined JSON & Markdown scorecard
 */
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const USAGE = `Usage:
  node score.mjs --track build --dir <buildDir> [--repo-root <path>] [--harness <name>] [--model <label>] [--json <out.json>] [--browser]
  node score.mjs --track extract --dir <codebaseDir> --brief <brief.md> [--repo-root <path>] [--harness <name>] [--model <label>] [--json <out.json>]
  node score.mjs --track summary --inputs <a.json,b.json,...> --out-json <scorecard.json> --out-md <scorecard.md>

Exit codes:
  0  All required checks passed (or --help / --track summary succeeded)
  1  One or more required checks failed
  2  Invalid CLI usage, missing arguments, or unresolved --repo-root`;

const INTERFACES_VERIFY_REL = path.join(
  "skills",
  "riftspec-interfaces",
  "scripts",
  "riftspec-interfaces-verify.mjs",
);
const EXTRACT_LINT_REL = path.join(
  "skills",
  "riftspec-blueprints",
  "scripts",
  "riftspec-blueprints-extract-lint.mjs",
);

const REQUIRED_BUILD_FILES = [
  "index.html",
  "blueprints.html",
  "theme.css",
  "styles.css",
  "src/catalog.mjs",
  "src/scheduler.mjs",
  "src/storage.mjs",
  "src/app.mjs",
];

// Dynamically assembled personal-path patterns so this file never contains a literal personal path.
const PERSONAL_PATH_RULES = [
  { name: "personal path", re: new RegExp(["\\/", "home\\/[A-Za-z0-9_.-]+"].join("")) },
  { name: "personal path", re: new RegExp(["\\/", "Users\\/[A-Za-z0-9_.-]+"].join("")) },
  { name: "personal file URL", re: new RegExp(["file:", "\\/\\/\\/"].join("")) },
];

const XSS_RULES = [
  { name: "innerHTML", re: /(?:\.\s*innerHTML\b|\[\s*["']innerHTML["']\s*\])/ },
  { name: "outerHTML", re: /(?:\.\s*outerHTML\b|\[\s*["']outerHTML["']\s*\])/ },
  { name: "insertAdjacentHTML", re: /(?:\.\s*insertAdjacentHTML\b|\[\s*["']insertAdjacentHTML["']\s*\])/ },
  { name: "document.write", re: /\bdocument\s*\.\s*write(?:ln)?\s*\(/ },
  { name: "eval(", re: /\beval\s*\(/ },
  { name: "new Function", re: /\bnew\s+Function\s*\(/ },
];

const CDN_RULES = [
  {
    name: "external CDN/script/font URL",
    re: /(?:https?:\/\/cdn\.|fonts\.googleapis\.com|fonts\.gstatic\.com|googletagmanager\.com|unpkg\.com|jsdelivr\.net)/i,
  },
];

const ROOT_PATH_RULES = [
  {
    name: "root-anchored asset path",
    re: /(?:\bsrc\s*=\s*["']\/(?!\/)|\bhref\s*=\s*["']\/assets\/|\burl\(\s*["']?\/assets\/)/i,
  },
];

function usageExit(msg) {
  if (msg) console.error(`Error: ${msg}\n`);
  console.error(USAGE);
  process.exit(2);
}

function parseArgs(argv) {
  const opts = {
    track: null,
    dir: null,
    brief: null,
    repoRoot: null,
    harness: "unknown",
    model: "unknown",
    json: null,
    browser: false,
    inputs: null,
    outJson: null,
    outMd: null,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const nextVal = () => {
      if (i + 1 >= argv.length || argv[i + 1].startsWith("--")) {
        usageExit(`${arg} requires a value`);
      }
      return argv[++i];
    };

    switch (arg) {
      case "-h":
      case "--help":
        opts.help = true;
        break;
      case "--track":
        opts.track = nextVal();
        break;
      case "--dir":
        opts.dir = nextVal();
        break;
      case "--brief":
        opts.brief = nextVal();
        break;
      case "--repo-root":
        opts.repoRoot = nextVal();
        break;
      case "--harness":
        opts.harness = nextVal();
        break;
      case "--model":
        opts.model = nextVal();
        break;
      case "--json":
        opts.json = nextVal();
        break;
      case "--browser":
        opts.browser = true;
        break;
      case "--inputs":
        opts.inputs = nextVal();
        break;
      case "--out-json":
        opts.outJson = nextVal();
        break;
      case "--out-md":
        opts.outMd = nextVal();
        break;
      default:
        usageExit(`Unknown argument "${arg}"`);
    }
  }
  return opts;
}

function hasSkillScripts(candidateRoot) {
  return (
    fs.existsSync(path.join(candidateRoot, INTERFACES_VERIFY_REL)) &&
    fs.existsSync(path.join(candidateRoot, EXTRACT_LINT_REL))
  );
}

function resolveRepoRoot(cliRepoRoot) {
  if (cliRepoRoot) {
    const abs = path.resolve(cliRepoRoot);
    if (!hasSkillScripts(abs)) {
      usageExit(`--repo-root "${cliRepoRoot}" does not contain required Riftspec skill scripts`);
    }
    return abs;
  }

  if (process.env.RIFTSPEC_ROOT) {
    const abs = path.resolve(process.env.RIFTSPEC_ROOT);
    if (hasSkillScripts(abs)) {
      return abs;
    }
  }

  let cursor = __dirname;
  for (;;) {
    if (hasSkillScripts(cursor)) {
      return cursor;
    }
    const parent = path.dirname(cursor);
    if (parent === cursor) break;
    cursor = parent;
  }

  usageExit(
    "Could not resolve Riftspec repository root. Pass --repo-root <path> or set RIFTSPEC_ROOT.",
  );
}

const DEFAULT_EXCLUDE_DIRS = ["node_modules", ".git", "_internal"];

function walkFiles(rootDir, opts = {}) {
  const excludeDirs = new Set(opts.excludeDirs || DEFAULT_EXCLUDE_DIRS);
  const out = [];
  function visit(currentDir) {
    let entries;
    try {
      entries = fs.readdirSync(currentDir, { withFileTypes: true });
    } catch {
      return;
    }
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      const full = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        if (excludeDirs.has(entry.name)) continue;
        visit(full);
      } else if (entry.isFile()) {
        out.push(full);
      }
    }
  }
  visit(rootDir);
  return out;
}

const REGEX_PRECEDING_KEYWORDS = new Set([
  "return",
  "throw",
  "case",
  "delete",
  "void",
  "typeof",
  "yield",
  "await",
  "in",
  "instanceof",
  "of",
  "new",
  "else",
  "do",
]);
const CONTROL_PAREN_KEYWORDS = new Set(["if", "while", "for", "with"]);

function scanRegexLiteralEnd(content, startIdx) {
  const len = content.length;
  let j = startIdx + 1;
  let inCharClass = false;
  while (j < len) {
    const c = content[j];
    if (c === "\n" || c === "\r") return -1;
    if (c === "\\") {
      if (j + 1 >= len || content[j + 1] === "\n" || content[j + 1] === "\r") return -1;
      j += 2;
      continue;
    }
    if (c === "[") {
      inCharClass = true;
    } else if (c === "]") {
      inCharClass = false;
    } else if (c === "/" && !inCharClass) {
      return j;
    }
    j++;
  }
  return -1;
}

/**
 * Strip comments while preserving exact line breaks so line numbers stay 1:1.
 */
function stripCommentsPreservingLines(content, ext) {
  const blank = (match) => match.replace(/[^\r\n]/g, " ");
  if (ext === ".html") {
    return content.replace(/<!--[\s\S]*?-->/g, blank);
  }
  if (ext === ".css") {
    return content.replace(/\/\*[\s\S]*?\*\//g, blank);
  }
  if (ext === ".mjs" || ext === ".js") {
    // Strip /* ... */ and // ... while respecting quoted strings, template literals, and regex literals
    let out = "";
    let i = 0;
    const len = content.length;
    let inSingle = false;
    let inDouble = false;
    let inTemplate = false;
    let regexAllowed = true;
    let afterDot = false;
    let lastIdent = "";
    const parenStack = [];
    const templateBraceStack = [];

    while (i < len) {
      const ch = content[i];
      const next = content[i + 1];

      if (inSingle || inDouble) {
        if (ch === "\\") {
          out += ch + (next ?? "");
          i += 2;
          continue;
        }
        if ((inSingle && ch === "'") || (inDouble && ch === '"')) {
          inSingle = false;
          inDouble = false;
          regexAllowed = false;
          afterDot = false;
          lastIdent = "";
        }
        out += ch;
        i++;
        continue;
      }

      if (inTemplate) {
        if (ch === "\\") {
          out += ch + (next ?? "");
          i += 2;
          continue;
        }
        if (ch === "$" && next === "{") {
          inTemplate = false;
          templateBraceStack.push(0);
          regexAllowed = true;
          afterDot = false;
          lastIdent = "";
          out += "${";
          i += 2;
          continue;
        }
        if (ch === "`") {
          inTemplate = false;
          regexAllowed = false;
          afterDot = false;
          lastIdent = "";
        }
        out += ch;
        i++;
        continue;
      }

      if (ch === "/" && next === "*") {
        out += "  ";
        i += 2;
        while (i < len && !(content[i] === "*" && content[i + 1] === "/")) {
          out += content[i] === "\n" || content[i] === "\r" ? content[i] : " ";
          i++;
        }
        if (i < len) {
          out += "  ";
          i += 2;
        }
        continue;
      }
      if (ch === "/" && next === "/") {
        out += "  ";
        i += 2;
        while (i < len && content[i] !== "\n" && content[i] !== "\r") {
          out += " ";
          i++;
        }
        continue;
      }
      if (ch === "/" && regexAllowed) {
        const endIdx = scanRegexLiteralEnd(content, i);
        if (endIdx !== -1) {
          out += content.slice(i, endIdx + 1);
          i = endIdx + 1;
          regexAllowed = false;
          afterDot = false;
          lastIdent = "";
          continue;
        }
      }
      if (ch === "'") {
        inSingle = true;
        out += ch;
        i++;
        continue;
      }
      if (ch === '"') {
        inDouble = true;
        out += ch;
        i++;
        continue;
      }
      if (ch === "`") {
        inTemplate = true;
        out += ch;
        i++;
        continue;
      }

      if (ch === " " || ch === "\t" || ch === "\n" || ch === "\r" || ch === "\f" || ch === "\v") {
        out += ch;
        i++;
        continue;
      }

      if (/[A-Za-z_$]/.test(ch)) {
        let j = i + 1;
        while (j < len && /[A-Za-z0-9_$]/.test(content[j])) j++;
        const word = content.slice(i, j);
        out += word;
        regexAllowed = !afterDot && REGEX_PRECEDING_KEYWORDS.has(word);
        lastIdent = afterDot ? "" : word;
        afterDot = false;
        i = j;
        continue;
      }

      if (/[0-9]/.test(ch)) {
        let j = i + 1;
        while (j < len && /[0-9A-Za-z_.]/.test(content[j])) j++;
        out += content.slice(i, j);
        regexAllowed = false;
        afterDot = false;
        lastIdent = "";
        i = j;
        continue;
      }

      if ((ch === "+" && next === "+") || (ch === "-" && next === "-")) {
        out += ch + next;
        regexAllowed = false;
        afterDot = false;
        lastIdent = "";
        i += 2;
        continue;
      }

      if (ch === "(") {
        parenStack.push(CONTROL_PAREN_KEYWORDS.has(lastIdent));
        regexAllowed = true;
        afterDot = false;
        lastIdent = "";
        out += ch;
        i++;
        continue;
      }
      if (ch === ")") {
        const wasControl = parenStack.length > 0 ? parenStack.pop() : false;
        regexAllowed = wasControl;
        afterDot = false;
        lastIdent = "";
        out += ch;
        i++;
        continue;
      }
      if (ch === "{") {
        if (templateBraceStack.length > 0) {
          templateBraceStack[templateBraceStack.length - 1] += 1;
        }
        regexAllowed = true;
        afterDot = false;
        lastIdent = "";
        out += ch;
        i++;
        continue;
      }
      if (ch === "}") {
        if (templateBraceStack.length > 0) {
          if (templateBraceStack[templateBraceStack.length - 1] === 0) {
            templateBraceStack.pop();
            inTemplate = true;
            out += ch;
            i++;
            continue;
          }
          templateBraceStack[templateBraceStack.length - 1] -= 1;
        }
        regexAllowed = true;
        afterDot = false;
        lastIdent = "";
        out += ch;
        i++;
        continue;
      }
      if (ch === "]") {
        regexAllowed = false;
        afterDot = false;
        lastIdent = "";
        out += ch;
        i++;
        continue;
      }
      if (ch === ".") {
        regexAllowed = false;
        afterDot = true;
        lastIdent = "";
        out += ch;
        i++;
        continue;
      }

      regexAllowed = true;
      afterDot = false;
      lastIdent = "";
      out += ch;
      i++;
    }
    return out;
  }
  return content;
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const addr = srv.address();
      const port = typeof addr === "object" && addr ? addr.port : 0;
      srv.close(() => resolve(port));
    });
  });
}

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

function startStaticServer(rootDir) {
  const absRoot = path.resolve(rootDir);
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      try {
        const reqUrl = new URL(req.url || "/", "http://127.0.0.1");
        let pathname = decodeURIComponent(reqUrl.pathname);
        if (pathname === "/" || pathname.endsWith("/")) pathname += "index.html";
        const filePath = path.resolve(absRoot, "." + pathname);
        if (!isLexicallyInsideDir(absRoot, filePath)) {
          res.writeHead(403);
          res.end("Forbidden");
          return;
        }
        if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
          res.writeHead(404);
          res.end("Not Found");
          return;
        }
        if (!isInsideDir(absRoot, filePath)) {
          res.writeHead(403);
          res.end("Forbidden");
          return;
        }
        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
        fs.createReadStream(filePath).pipe(res);
      } catch {
        res.writeHead(500);
        res.end("Server Error");
      }
    });
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

async function waitForBidiSocket(bidiPort, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const ws = new globalThis.WebSocket(`ws://127.0.0.1:${bidiPort}/session`);
      await new Promise((resolve, reject) => {
        ws.addEventListener("open", resolve, { once: true });
        ws.addEventListener("error", reject, { once: true });
      });
      return ws;
    } catch {
      await new Promise((r) => setTimeout(r, 250));
    }
  }
  throw new Error(`Timed out waiting for Firefox WebDriver BiDi on port ${bidiPort}`);
}

const BIDI_COMMAND_TIMEOUT_MS = 15000;

class BidiSession {
  constructor(ws) {
    this.ws = ws;
    this.nextId = 1;
    this.pending = new Map();
    this.pageErrors = [];
    this.closedError = null;

    const failAllPending = (err) => {
      if (!this.closedError) this.closedError = err;
      for (const entry of this.pending.values()) {
        clearTimeout(entry.timer);
        entry.reject(err);
      }
      this.pending.clear();
    };

    ws.addEventListener("close", (ev) => {
      const code = typeof ev?.code === "number" ? ev.code : "unknown";
      failAllPending(new Error(`WebDriver BiDi WebSocket closed (code ${code})`));
    });
    ws.addEventListener("error", () => {
      failAllPending(new Error("WebDriver BiDi WebSocket error"));
    });

    ws.addEventListener("message", (ev) => {
      let msg;
      try {
        msg = JSON.parse(String(ev.data));
      } catch {
        return;
      }
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject, timer } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        clearTimeout(timer);
        if (msg.type === "error") {
          reject(new Error(`${msg.error}: ${msg.message}`));
        } else {
          resolve(msg.result);
        }
      } else if (msg.type === "event" && msg.method === "log.entryAdded") {
        const p = msg.params || {};
        if (p.level === "error" || p.type === "javascript") {
          this.pageErrors.push(p.text || JSON.stringify(p));
        }
      }
    });
  }

  send(method, params = {}, timeoutMs = BIDI_COMMAND_TIMEOUT_MS) {
    if (this.closedError) {
      return Promise.reject(this.closedError);
    }
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`WebDriver BiDi command "${method}" timed out after ${timeoutMs}ms`));
        }
      }, timeoutMs);
      this.pending.set(id, { resolve, reject, timer });
      try {
        this.ws.send(JSON.stringify({ id, method, params }));
      } catch (err) {
        clearTimeout(timer);
        this.pending.delete(id);
        reject(err instanceof Error ? err : new Error(String(err)));
      }
    });
  }

  async evalJson(context, body) {
    const res = await this.send("script.evaluate", {
      expression: `(async () => { ${body} })().then((v) => JSON.stringify(v))`,
      target: { context },
      awaitPromise: true,
    });
    if (res.type === "exception") {
      throw new Error(res.exceptionDetails?.text || "Page script exception");
    }
    return JSON.parse(res.result.value);
  }
}

async function runBrowserReflowCheck(buildDir) {
  const missingPages = ["index.html", "blueprints.html"].filter(
    (p) => !fs.existsSync(path.join(buildDir, p)),
  );
  if (missingPages.length > 0) {
    return {
      status: "FAIL",
      detail: `missing required HTML page(s) for browser check: ${missingPages.join(", ")}`,
      failures: missingPages.map((p) => `browser-reflow: missing ${p}`),
    };
  }
  const ffCheck = spawnSync("firefox", ["--version"], { encoding: "utf8" });
  if (ffCheck.error || ffCheck.status !== 0) {
    return { status: "SKIP", detail: "firefox unavailable on PATH", failures: [] };
  }
  if (typeof globalThis.WebSocket !== "function") {
    return { status: "SKIP", detail: "global WebSocket unavailable in Node runtime", failures: [] };
  }

  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), "qb-parity-ff-"));
  let server = null;
  let ff = null;
  let ws = null;
  const failures = [];

  try {
    const started = await startStaticServer(buildDir);
    server = started.server;
    const bidiPort = await getFreePort();
    ff = spawn(
      "firefox",
      [
        "--headless",
        "--no-remote",
        "--profile",
        profileDir,
        "--remote-debugging-port",
        String(bidiPort),
        "about:blank",
      ],
      { stdio: "ignore" },
    );

    ws = await waitForBidiSocket(bidiPort);
    const bidi = new BidiSession(ws);
    await bidi.send("session.new", { capabilities: {} });
    await bidi.send("session.subscribe", { events: ["log.entryAdded"] });
    const tree = await bidi.send("browsingContext.getTree", {});
    const context = tree.contexts[0].context;

    const pages = ["index.html", "blueprints.html"];
    const viewports = [
      { width: 320, height: 800 },
      { width: 768, height: 1024 },
      { width: 1280, height: 900 },
      { width: 1440, height: 900 },
    ];

    for (const page of pages) {
      const url = `http://127.0.0.1:${started.port}/${page}`;
      await bidi.send("browsingContext.navigate", { context, url, wait: "complete" });
      await new Promise((r) => setTimeout(r, 200));

      for (const vp of viewports) {
        await bidi.send("browsingContext.setViewport", {
          context,
          viewport: { width: vp.width, height: vp.height },
          devicePixelRatio: 1,
        });
        await new Promise((r) => setTimeout(r, 120));
        const metrics = await bidi.evalJson(
          context,
          `return { innerWidth: window.innerWidth, scrollWidth: document.documentElement.scrollWidth };`,
        );
        if (metrics.scrollWidth > metrics.innerWidth) {
          failures.push(
            `browser-reflow: ${page} [${vp.width}x${vp.height}] overflow scrollWidth=${metrics.scrollWidth} > innerWidth=${metrics.innerWidth}`,
          );
        }
      }
    }

    if (bidi.pageErrors.length > 0) {
      for (const err of bidi.pageErrors.slice(0, 10)) {
        failures.push(`browser-reflow: uncaught page error: ${err}`);
      }
    }

    if (failures.length > 0) {
      return {
        status: "FAIL",
        detail: `${failures.length} reflow/runtime issue(s) across 8 page/viewport combinations`,
        failures,
      };
    }
    return {
      status: "PASS",
      detail: "0 horizontal overflow & 0 page errors across index.html + blueprints.html (4 viewports, light-only)",
      failures: [],
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      status: "FAIL",
      detail: `headless Firefox check error: ${msg}`,
      failures: [`browser-reflow: ${msg}`],
    };
  } finally {
    if (ws) {
      try {
        ws.close();
      } catch {
        // ignore
      }
    }
    if (ff && !ff.killed) {
      try {
        ff.kill("SIGTERM");
        await new Promise((r) => setTimeout(r, 250));
        if (ff.exitCode === null) ff.kill("SIGKILL");
      } catch {
        // ignore
      }
    }
    if (server) {
      await new Promise((r) => server.close(() => r()));
    }
    try {
      fs.rmSync(profileDir, { recursive: true, force: true });
    } catch {
      // ignore
    }
  }
}

async function runBuildTrack(opts) {
  if (!opts.dir) usageExit("--track build requires --dir <buildDir>");
  const buildDir = path.resolve(opts.dir);
  if (!fs.existsSync(buildDir) || !fs.statSync(buildDir).isDirectory()) {
    usageExit(`--dir "${opts.dir}" does not exist or is not a directory`);
  }
  const repoRoot = resolveRepoRoot(opts.repoRoot);

  const checks = [];
  const failures = [];

  // 1. required-files
  {
    const missing = REQUIRED_BUILD_FILES.filter((rel) => {
      const full = path.join(buildDir, rel);
      return !fs.existsSync(full) || !fs.statSync(full).isFile();
    });
    if (missing.length > 0) {
      const detail = `missing required files: ${missing.join(", ")}`;
      checks.push({ id: "required-files", status: "FAIL", detail });
      for (const m of missing) failures.push(`required-files: missing ${m}`);
    } else {
      checks.push({
        id: "required-files",
        status: "PASS",
        detail: `${REQUIRED_BUILD_FILES.length}/${REQUIRED_BUILD_FILES.length} required files present`,
      });
    }
  }

  // 2. js-syntax
  {
    const mjsFiles = walkFiles(buildDir, { excludeDirs: DEFAULT_EXCLUDE_DIRS }).filter((f) => f.endsWith(".mjs"));
    const syntaxErrors = [];
    if (mjsFiles.length === 0) {
      syntaxErrors.push("js-syntax: no .mjs files found");
    } else {
      for (const fp of mjsFiles) {
        const rel = path.relative(buildDir, fp).split(path.sep).join("/");
        const res = spawnSync(process.execPath, ["--check", fp], { encoding: "utf8" });
        if (res.status !== 0) {
          const errLine = (res.stderr || res.stdout || "syntax error").trim().split(/\r?\n/)[0];
          syntaxErrors.push(`js-syntax: ${rel}: ${errLine}`);
        }
      }
    }
    if (syntaxErrors.length > 0) {
      checks.push({ id: "js-syntax", status: "FAIL", detail: `${syntaxErrors.length} syntax error(s)` });
      failures.push(...syntaxErrors);
    } else {
      checks.push({ id: "js-syntax", status: "PASS", detail: `${mjsFiles.length} .mjs file(s) valid` });
    }
  }

  // 3. static-hygiene
  {
    const exts = new Set([".html", ".css", ".mjs", ".js"]);
    const allWebFiles = walkFiles(buildDir, { excludeDirs: DEFAULT_EXCLUDE_DIRS }).filter((fp) => {
      const ext = path.extname(fp).toLowerCase();
      if (!exts.has(ext)) return false;
      const rel = path.relative(buildDir, fp).split(path.sep).join("/");
      if (rel === "gate.mjs" || rel.startsWith("tests/")) return false;
      return true;
    });

    const hygieneFindings = [];
    for (const fp of allWebFiles) {
      const rel = path.relative(buildDir, fp).split(path.sep).join("/");
      const ext = path.extname(fp).toLowerCase();
      const raw = fs.readFileSync(fp, "utf8");
      const rawLines = raw.split(/\r?\n/);
      const strippedLines = stripCommentsPreservingLines(raw, ext).split(/\r?\n/);

      for (let idx = 0; idx < rawLines.length; idx++) {
        const lineNo = idx + 1;
        const codeLine = strippedLines[idx] ?? "";
        const rawLine = rawLines[idx];

        if (ext === ".mjs" || ext === ".js" || ext === ".html") {
          for (const rule of XSS_RULES) {
            if (rule.re.test(codeLine)) {
              hygieneFindings.push(`static-hygiene: ${rel}:${lineNo} forbidden XSS sink (${rule.name})`);
            }
          }
        }
        for (const rule of CDN_RULES) {
          if (rule.re.test(rawLine)) {
            hygieneFindings.push(`static-hygiene: ${rel}:${lineNo} ${rule.name}`);
          }
        }
        for (const rule of ROOT_PATH_RULES) {
          if (rule.re.test(rawLine)) {
            hygieneFindings.push(`static-hygiene: ${rel}:${lineNo} ${rule.name}`);
          }
        }
        for (const rule of PERSONAL_PATH_RULES) {
          if (rule.re.test(rawLine)) {
            hygieneFindings.push(`static-hygiene: ${rel}:${lineNo} ${rule.name}`);
          }
        }
      }
    }

    if (hygieneFindings.length > 0) {
      checks.push({
        id: "static-hygiene",
        status: "FAIL",
        detail: `${hygieneFindings.length} hygiene violation(s)`,
      });
      failures.push(...hygieneFindings);
    } else {
      checks.push({
        id: "static-hygiene",
        status: "PASS",
        detail: `${allWebFiles.length} file(s) clean (0 XSS sinks, 0 CDNs, 0 root asset paths, 0 personal paths)`,
      });
    }
  }

  // 4. wcag-theme
  {
    const themePath = path.join(buildDir, "theme.css");
    if (!fs.existsSync(themePath) || !fs.statSync(themePath).isFile()) {
      checks.push({ id: "wcag-theme", status: "FAIL", detail: "missing theme.css" });
      failures.push("wcag-theme: missing theme.css");
    } else {
      const verifyScript = path.join(repoRoot, INTERFACES_VERIFY_REL);
      const res = spawnSync(process.execPath, [verifyScript, "--theme-css", themePath, "--mode", "light"], {
        cwd: repoRoot,
        encoding: "utf8",
      });
      if (res.status !== 0) {
        const snippet = [res.stderr, res.stdout].filter(Boolean).join("\n").trim().split(/\r?\n/).slice(0, 4).join(" | ");
        checks.push({ id: "wcag-theme", status: "FAIL", detail: snippet || `exit ${res.status}` });
        failures.push(`wcag-theme: ${snippet || `exit ${res.status}`}`);
      } else {
        const lightCheck = verifyLightSurfaceBase100(themePath);
        if (!lightCheck.ok) {
          checks.push({ id: "wcag-theme", status: "FAIL", detail: lightCheck.error });
          failures.push(`wcag-theme: ${lightCheck.error}`);
        } else {
          checks.push({
            id: "wcag-theme",
            status: "PASS",
            detail: "theme.css passed 53/53 light-mode WCAG 2.1 AA + 1.4.11 pairs",
          });
        }
      }
    }
  }

  // 5. self-gate
  {
    const gatePath = path.join(buildDir, "gate.mjs");
    const testsDir = path.join(buildDir, "tests");
    const testFiles = fs.existsSync(testsDir) && fs.statSync(testsDir).isDirectory()
      ? fs.readdirSync(testsDir).filter((f) => f.endsWith(".test.mjs")).sort().map((f) => path.join(testsDir, f))
      : [];

    if (fs.existsSync(gatePath) && fs.statSync(gatePath).isFile()) {
      const res = spawnSync(process.execPath, [gatePath], {
        cwd: buildDir,
        encoding: "utf8",
        timeout: 30000,
      });
      if (res.status !== 0) {
        const msg = res.error
          ? res.error.message
          : ([res.stderr, res.stdout].filter(Boolean).join("\n").trim().split(/\r?\n/).slice(-3).join(" | ") || `exit ${res.status}`);
        checks.push({ id: "self-gate", status: "FAIL", detail: `gate.mjs failed: ${msg}` });
        failures.push(`self-gate: gate.mjs failed: ${msg}`);
      } else {
        checks.push({ id: "self-gate", status: "PASS", detail: "node gate.mjs exited 0" });
      }
    } else if (testFiles.length > 0) {
      const res = spawnSync(process.execPath, ["--test", ...testFiles], {
        cwd: buildDir,
        encoding: "utf8",
        timeout: 30000,
      });
      if (res.status !== 0) {
        const msg = res.error
          ? res.error.message
          : ([res.stderr, res.stdout].filter(Boolean).join("\n").trim().split(/\r?\n/).slice(-3).join(" | ") || `exit ${res.status}`);
        checks.push({ id: "self-gate", status: "FAIL", detail: `node --test failed: ${msg}` });
        failures.push(`self-gate: node --test failed: ${msg}`);
      } else {
        checks.push({
          id: "self-gate",
          status: "PASS",
          detail: `node --test (${testFiles.length} file(s)) exited 0`,
        });
      }
    } else {
      checks.push({ id: "self-gate", status: "FAIL", detail: "missing gate.mjs and tests/*.test.mjs" });
      failures.push("self-gate: missing gate.mjs and tests/*.test.mjs");
    }
  }

  // 6. browser-reflow (optional --browser)
  if (opts.browser) {
    const br = await runBrowserReflowCheck(buildDir);
    checks.push({ id: "browser-reflow", status: br.status, detail: br.detail });
    if (br.failures.length > 0) failures.push(...br.failures);
  }

  const counted = checks.filter((c) => c.status !== "SKIP");
  const score = counted.filter((c) => c.status === "PASS").length;
  const total = counted.length;
  const passed = checks.every((c) => c.status !== "FAIL");

  const report = {
    track: "build",
    harness: opts.harness,
    model: opts.model,
    dir: opts.dir,
    passed,
    score,
    total,
    checks,
    failures,
    generatedAt: new Date().toISOString(),
  };

  emitReport(report, opts.json);
  process.exit(passed ? 0 : 1);
}

function hexRelativeLuminance(hex) {
  const m = String(hex || "").trim().match(/^#([0-9a-fA-F]{6})$/);
  if (!m) return null;
  const c = m[1];
  const lin = (channel) => {
    const s = parseInt(channel, 16) / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(c.slice(0, 2)) + 0.7152 * lin(c.slice(2, 4)) + 0.0722 * lin(c.slice(4, 6));
}

function verifyLightSurfaceBase100(themePath) {
  const css = fs.readFileSync(themePath, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const matches = [...css.matchAll(/--color-base-100\s*:\s*([^;]+);/g)];
  if (matches.length === 0) {
    return { ok: false, error: "--color-base-100 not defined in theme.css" };
  }
  for (const m of matches) {
    const val = m[1].trim();
    const l = hexRelativeLuminance(val);
    if (l === null) {
      return { ok: false, error: `--color-base-100 (${val}) is not a valid 6-digit hex color` };
    }
    if (l < 0.7) {
      return {
        ok: false,
        error: `--color-base-100 (${val}) relative luminance ${l.toFixed(3)} < 0.700 (must be a genuinely light surface; dark Obsidian rejected)`,
      };
    }
  }
  return { ok: true };
}

function isLexicallyInsideDir(baseDir, targetPath) {
  const rel = path.relative(baseDir, targetPath);
  return rel === "" || (!rel.startsWith(".." + path.sep) && rel !== ".." && !path.isAbsolute(rel));
}

function isInsideDir(baseDir, targetPath) {
  let realBase;
  let realTarget;
  try {
    realBase = fs.realpathSync(baseDir);
    realTarget = fs.realpathSync(targetPath);
  } catch {
    return false;
  }
  const rel = path.relative(realBase, realTarget);
  return rel === "" || (!rel.startsWith(".." + path.sep) && rel !== ".." && !path.isAbsolute(rel));
}

function getFileLineCount(filePath, cache) {
  if (cache.has(filePath)) return cache.get(filePath);
  const content = fs.readFileSync(filePath, "utf8");
  const lines = content.split(/\r?\n/);
  // Trim single trailing empty element after final newline
  const count = lines.length > 1 && lines[lines.length - 1] === "" ? lines.length - 1 : lines.length;
  cache.set(filePath, count);
  return count;
}

function cleanMarkdownCell(cell) {
  return cell
    .trim()
    .replace(/^[`*_"]+|[`*_"]+$/g, "")
    .trim();
}

function verifyDiskCitations(codebaseDir, briefPath) {
  const absCodebase = path.resolve(codebaseDir);
  const lines = fs.readFileSync(briefPath, "utf8").split(/\r?\n/);
  const declaredSources = new Map(); // S1 -> { rawPath, resolved, exists, isDir, escaped }
  const invalid = [];
  const lineCountCache = new Map();

  let inSources = false;
  let fence = null;
  let idCol = 0;
  let pathCol = 1;

  // Pass 1: parse ## Sources section
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const trimmed = raw.trim();

    const fm = trimmed.match(/^(`{3,}|~{3,})/);
    if (fm) {
      if (!fence) {
        const rest = trimmed.slice(fm[1].length);
        if (fm[1][0] !== "`" || !rest.includes("`")) {
          fence = { ch: fm[1][0], len: fm[1].length };
          continue;
        }
      } else if (fm[1][0] === fence.ch && fm[1].length >= fence.len && trimmed === fm[1]) {
        fence = null;
        continue;
      }
    }
    if (fence) continue;

    if (/^##\s+/.test(trimmed)) {
      if (/^##\s+(?:\d+\.\s+)?Sources\s*$/i.test(trimmed)) {
        inSources = true;
        idCol = 0;
        pathCol = 1;
      } else {
        inSources = false;
      }
      continue;
    }

    if (!inSources || !trimmed || /^\|\s*:?-{2,}/.test(trimmed)) continue;

    if (trimmed.startsWith("|")) {
      const cells = trimmed
        .replace(/^\|/, "")
        .replace(/\|$/, "")
        .split("|")
        .map((c) => c.trim());
      const firstId = cleanMarkdownCell(cells[idCol] || "");
      if (!/^S\d+$/.test(firstId)) {
        const foundId = cells.findIndex((c) => /^id$/i.test(cleanMarkdownCell(c)));
        const foundPath = cells.findIndex((c) =>
          /(?:path|origin|location|file|source|artifact)/i.test(cleanMarkdownCell(c)),
        );
        if (foundId !== -1) idCol = foundId;
        if (foundPath !== -1) pathCol = foundPath;
        continue;
      }
      const sid = firstId;
      const rawPath = cleanMarkdownCell(cells[pathCol] || "");
      registerDeclaredSource(sid, rawPath, i + 1);
    } else {
      // Fallback bullet formats:
      // 1) Pipe-delimited bullet: - S1 | codebase | index.html | sha256:...
      const pipeBullet = trimmed.match(/^(?:[-*+]|\d+\.)\s+\*{0,2}(S\d+)\*{0,2}\s*\|(.+)$/);
      if (pipeBullet) {
        const restCells = pipeBullet[2].split("|").map((c) => cleanMarkdownCell(c));
        const isFamily = /^(?:codebase|docs|infra|conversations|other)$/i.test(restCells[0] || "");
        const rawPath = isFamily ? restCells[1] || "" : restCells[0] || "";
        registerDeclaredSource(pipeBullet[1], rawPath, i + 1);
        continue;
      }
      // 2) Colon/dash bullet: - S1: `src/app.mjs` ...
      const bm = trimmed.match(/^(?:[-*+]|\d+\.)\s+\*{0,2}(S\d+)\*{0,2}\s*[:—-]\s*`?([^\s`,;]+)`?/);
      if (bm) {
        registerDeclaredSource(bm[1], cleanMarkdownCell(bm[2]), i + 1);
      }
    }
  }

  function registerDeclaredSource(sid, rawPath, lineNo) {
    if (!rawPath) {
      invalid.push(`line ${lineNo}: source ${sid} has empty path`);
      declaredSources.set(sid, { rawPath, resolved: null, exists: false, isDir: false, escaped: false });
      return;
    }
    const normalized = rawPath === "./" ? "." : rawPath.replace(/^\.\//, "");
    const resolved = path.resolve(absCodebase, normalized);
    if (!isLexicallyInsideDir(absCodebase, resolved)) {
      invalid.push(`line ${lineNo}: source ${sid} path "${rawPath}" escapes codebase directory`);
      declaredSources.set(sid, { rawPath, resolved, exists: false, isDir: false, escaped: true });
      return;
    }
    if (!fs.existsSync(resolved)) {
      invalid.push(`line ${lineNo}: source ${sid} path "${rawPath}" does not exist on disk`);
      declaredSources.set(sid, { rawPath, resolved, exists: false, isDir: false, escaped: false });
      return;
    }
    if (!isInsideDir(absCodebase, resolved)) {
      invalid.push(`line ${lineNo}: source ${sid} path "${rawPath}" escapes codebase directory via symlink`);
      declaredSources.set(sid, { rawPath, resolved, exists: false, isDir: false, escaped: true });
      return;
    }
    const stat = fs.statSync(resolved);
    declaredSources.set(sid, {
      rawPath,
      resolved,
      exists: true,
      isDir: stat.isDirectory(),
      escaped: false,
    });
  }

  if (declaredSources.size === 0) {
    invalid.push("no S<n> sources declared in ## Sources");
  }

  // Pass 2: validate all inline citations outside ## Sources and outside fenced code blocks
  let citationsChecked = 0;
  let valid = 0;
  inSources = false;
  fence = null;

  function validateFileAndLines(targetFile, label, startLine, endLine, briefLineNo) {
    citationsChecked += 1;
    if (!isLexicallyInsideDir(absCodebase, targetFile)) {
      invalid.push(`line ${briefLineNo}: citation "${label}" escapes codebase directory`);
      return;
    }
    if (!fs.existsSync(targetFile) || !fs.statSync(targetFile).isFile()) {
      invalid.push(`line ${briefLineNo}: citation "${label}" references missing file`);
      return;
    }
    if (!isInsideDir(absCodebase, targetFile)) {
      invalid.push(`line ${briefLineNo}: citation "${label}" escapes codebase directory via symlink`);
      return;
    }
    if (startLine !== null) {
      const totalLines = getFileLineCount(targetFile, lineCountCache);
      const effectiveEnd = endLine !== null ? endLine : startLine;
      if (startLine < 1 || effectiveEnd < startLine || effectiveEnd > totalLines) {
        const relDisplay = path.relative(absCodebase, targetFile).split(path.sep).join("/");
        invalid.push(
          `line ${briefLineNo}: citation "${label}" out of range (${relDisplay} has ${totalLines} lines)`,
        );
        return;
      }
    }
    valid += 1;
  }

  for (let i = 0; i < lines.length; i++) {
    const lineNo = i + 1;
    const raw = lines[i];
    const trimmed = raw.trim();

    const fm = trimmed.match(/^(`{3,}|~{3,})/);
    if (fm) {
      if (!fence) {
        const rest = trimmed.slice(fm[1].length);
        if (fm[1][0] !== "`" || !rest.includes("`")) {
          fence = { ch: fm[1][0], len: fm[1].length };
          continue;
        }
      } else if (fm[1][0] === fence.ch && fm[1].length >= fence.len && trimmed === fm[1]) {
        fence = null;
        continue;
      }
    }
    if (fence) continue;

    if (/^##\s+/.test(trimmed)) {
      inSources = /^##\s+(?:\d+\.\s+)?Sources\s*$/i.test(trimmed);
      continue;
    }
    if (inSources) continue;

    const citeLine = raw.replace(/[*`]/g, "");

    // A. Match S<n>:<loc> tokens
    const sTokenRe = /\b(S\d+):([^\s,;)\]]+)/g;
    for (const m of citeLine.matchAll(sTokenRe)) {
      const sid = m[1];
      const rawLoc = m[2].replace(/[.,;:)\]]+$/, "");
      if (!rawLoc) continue;
      const fullToken = `${sid}:${rawLoc}`;
      const src = declaredSources.get(sid);

      if (!src) {
        citationsChecked += 1;
        invalid.push(`line ${lineNo}: citation "${fullToken}" references undeclared source ${sid}`);
        continue;
      }
      if (!src.exists) {
        citationsChecked += 1;
        invalid.push(`line ${lineNo}: citation "${fullToken}" points to invalid source ${sid} ("${src.rawPath}")`);
        continue;
      }

      // Pattern 1: pure line specifier (S1:L10-L20, S1:L10–L20, S1:L10, S1:10-20, S1:10–20, S1:10)
      const lineOnly = rawLoc.match(/^L?(\d+)(?:[-–]L?(\d+))?$/i);
      if (lineOnly) {
        if (src.isDir) {
          citationsChecked += 1;
          invalid.push(
            `line ${lineNo}: citation "${fullToken}" omits relative file path for directory source ${sid} ("${src.rawPath}")`,
          );
          continue;
        }
        const startLine = Number.parseInt(lineOnly[1], 10);
        const endLine = lineOnly[2] ? Number.parseInt(lineOnly[2], 10) : null;
        validateFileAndLines(src.resolved, fullToken, startLine, endLine, lineNo);
        continue;
      }

      // Pattern 2: relative file + line specifier (S1:src/app.mjs:10-20, S1:src/app.mjs:L10–L20, S1:index.html:10)
      const fileAndLine = rawLoc.match(/^(.+?):L?(\d+)(?:[-–]L?(\d+))?$/i);
      if (fileAndLine) {
        const subPath = fileAndLine[1].replace(/^\.\//, "");
        const startLine = Number.parseInt(fileAndLine[2], 10);
        const endLine = fileAndLine[3] ? Number.parseInt(fileAndLine[3], 10) : null;
        let targetFile;
        if (src.isDir) {
          targetFile = path.resolve(src.resolved, subPath);
        } else if (path.basename(src.resolved) === subPath || path.resolve(absCodebase, subPath) === src.resolved) {
          targetFile = src.resolved;
        } else {
          targetFile = path.resolve(absCodebase, subPath);
        }
        validateFileAndLines(targetFile, fullToken, startLine, endLine, lineNo);
        continue;
      }

      // Pattern 3: file path without line number on a directory source (e.g. S1:src/app.mjs)
      if (src.isDir) {
        const subPath = rawLoc.replace(/^\.\//, "");
        const targetFile = path.resolve(src.resolved, subPath);
        validateFileAndLines(targetFile, fullToken, null, null, lineNo);
      } else {
        citationsChecked += 1;
        invalid.push(
          `line ${lineNo}: citation "${fullToken}" has unrecognized or non-line locator "${rawLoc}" for file source ${sid}`,
        );
      }
    }

    // B. Match direct path/file.ext:10(-20)? citations outside already-matched S<n>:... tokens
    const withoutSTokens = citeLine.replace(sTokenRe, " ");
    const directRe =
      /(?:^|[\s(\[])((?:\.\.\/|\.\/)?[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)*\.(?:mjs|js|html|css|json|md|ts|tsx|jsx|py|sh|yml|yaml|txt)):L?(\d+)(?:[-–]L?(\d+))?(?=$|[\s.,;:)\]])/g;
    for (const dm of withoutSTokens.matchAll(directRe)) {
      const relFile = dm[1];
      const startLine = Number.parseInt(dm[2], 10);
      const endLine = dm[3] ? Number.parseInt(dm[3], 10) : null;
      const targetFile = path.resolve(absCodebase, relFile);
      const label = `${relFile}:${dm[2]}${dm[3] ? `-${dm[3]}` : ""}`;
      validateFileAndLines(targetFile, label, startLine, endLine, lineNo);
    }
  }

  if (valid === 0 && invalid.length === 0) {
    invalid.push("no valid on-disk file/line citations found in brief");
  }

  return {
    sourcesChecked: declaredSources.size,
    citationsChecked,
    valid,
    invalid,
  };
}

function runExtractTrack(opts) {
  if (!opts.dir) usageExit("--track extract requires --dir <codebaseDir>");
  if (!opts.brief) usageExit("--track extract requires --brief <brief.md>");
  const codebaseDir = path.resolve(opts.dir);
  const briefPath = path.resolve(opts.brief);
  if (!fs.existsSync(codebaseDir) || !fs.statSync(codebaseDir).isDirectory()) {
    usageExit(`--dir "${opts.dir}" does not exist or is not a directory`);
  }
  if (!fs.existsSync(briefPath) || !fs.statSync(briefPath).isFile()) {
    usageExit(`--brief "${opts.brief}" does not exist or is not a file`);
  }
  const repoRoot = resolveRepoRoot(opts.repoRoot);

  const checks = [];
  const failures = [];

  // 1. extract-lint
  {
    const lintScript = path.join(repoRoot, EXTRACT_LINT_REL);
    const res = spawnSync(process.execPath, [lintScript, briefPath], {
      cwd: repoRoot,
      encoding: "utf8",
    });
    const combined = [res.stdout, res.stderr].filter(Boolean).join("\n").trim();
    if (res.status !== 0) {
      const detail = combined.split(/\r?\n/).slice(0, 6).join(" | ") || `exit ${res.status}`;
      checks.push({ id: "extract-lint", status: "FAIL", detail });
      failures.push(`extract-lint: ${detail}`);
    } else {
      checks.push({ id: "extract-lint", status: "PASS", detail: combined || "extract-lint: OK" });
    }
  }

  // 2. disk-citations
  const diskCitations = verifyDiskCitations(codebaseDir, briefPath);
  if (diskCitations.invalid.length > 0 || diskCitations.valid < 1) {
    checks.push({
      id: "disk-citations",
      status: "FAIL",
      detail: `${diskCitations.valid}/${diskCitations.citationsChecked} valid, ${diskCitations.invalid.length} invalid`,
    });
    for (const inv of diskCitations.invalid) {
      failures.push(`disk-citations: ${inv}`);
    }
  } else {
    checks.push({
      id: "disk-citations",
      status: "PASS",
      detail: `${diskCitations.sourcesChecked} source(s), ${diskCitations.valid}/${diskCitations.citationsChecked} on-disk citations valid`,
    });
  }

  const passed = checks.every((c) => c.status === "PASS");
  const report = {
    track: "extract",
    harness: opts.harness,
    model: opts.model,
    dir: opts.dir,
    brief: opts.brief,
    passed,
    checks,
    diskCitations,
    failures,
    generatedAt: new Date().toISOString(),
  };

  emitReport(report, opts.json);
  process.exit(passed ? 0 : 1);
}

function checkStatus(report, id) {
  const found = (report.checks || []).find((c) => c.id === id);
  return found ? found.status : "—";
}

function escapeMdCell(val) {
  return String(val ?? "").replace(/\|/g, "\\|");
}

function runSummaryTrack(opts) {
  if (!opts.inputs) usageExit("--track summary requires --inputs <a.json,b.json,...>");
  if (!opts.outJson) usageExit("--track summary requires --out-json <scorecard.json>");
  if (!opts.outMd) usageExit("--track summary requires --out-md <scorecard.md>");

  const paths = opts.inputs
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (paths.length === 0) usageExit("--inputs must specify at least one JSON file");

  const builds = [];
  const extracts = [];

  for (const p of paths) {
    const abs = path.resolve(p);
    if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) {
      usageExit(`Input report not found: ${p}`);
    }
    let parsed;
    try {
      parsed = JSON.parse(fs.readFileSync(abs, "utf8"));
    } catch (err) {
      usageExit(`Invalid JSON in ${p}: ${err instanceof Error ? err.message : String(err)}`);
    }
    if (parsed.track === "build") builds.push(parsed);
    else if (parsed.track === "extract") extracts.push(parsed);
    else usageExit(`Unknown track "${parsed.track}" in ${p}`);
  }

  const generatedAt = new Date().toISOString();
  const scorecard = { generatedAt, builds, extracts };

  const outJsonPath = path.resolve(opts.outJson);
  fs.mkdirSync(path.dirname(outJsonPath), { recursive: true });
  fs.writeFileSync(outJsonPath, JSON.stringify(scorecard, null, 2) + "\n", "utf8");

  const md = [
    "# QuickBay 4-Harness Parity Scorecard",
    "",
    `Generated: ${generatedAt}`,
    "",
    "## Track A — Forward Build",
    "",
  ];

  if (builds.length === 0) {
    md.push("_No Track A build runs recorded._", "");
  } else {
    md.push(
      "| Harness | Model | Result | Score | Required Files | JS Syntax | Static Hygiene | WCAG Theme | Self Gate | Browser Reflow |",
      "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |",
    );
    for (const b of builds) {
      md.push(
        `| ${escapeMdCell(b.harness)} | ${escapeMdCell(b.model)} | ${b.passed ? "PASS" : "FAIL"} | ${b.score}/${b.total} | ${checkStatus(b, "required-files")} | ${checkStatus(b, "js-syntax")} | ${checkStatus(b, "static-hygiene")} | ${checkStatus(b, "wcag-theme")} | ${checkStatus(b, "self-gate")} | ${checkStatus(b, "browser-reflow")} |`,
      );
    }
    md.push("");
  }

  md.push("## Track B — Reverse Extract", "");
  if (extracts.length === 0) {
    md.push("_No Track B extract runs recorded._", "");
  } else {
    md.push(
      "| Harness | Model | Result | Extract Lint | Disk Citations | Valid / Checked | Invalid |",
      "| --- | --- | --- | --- | --- | --- | --- |",
    );
    for (const e of extracts) {
      const dc = e.diskCitations || { valid: 0, citationsChecked: 0, invalid: [] };
      md.push(
        `| ${escapeMdCell(e.harness)} | ${escapeMdCell(e.model)} | ${e.passed ? "PASS" : "FAIL"} | ${checkStatus(e, "extract-lint")} | ${checkStatus(e, "disk-citations")} | ${dc.valid}/${dc.citationsChecked} | ${(dc.invalid || []).length} |`,
      );
    }
    md.push("");
  }

  const outMdPath = path.resolve(opts.outMd);
  fs.mkdirSync(path.dirname(outMdPath), { recursive: true });
  fs.writeFileSync(outMdPath, md.join("\n"), "utf8");

  console.log(`PASS: summary written to ${opts.outJson} and ${opts.outMd} (${builds.length} build(s), ${extracts.length} extract(s))`);
  process.exit(0);
}

function emitReport(report, outJsonPath) {
  if (outJsonPath) {
    const abs = path.resolve(outJsonPath);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, JSON.stringify(report, null, 2) + "\n", "utf8");
  }
  for (const check of report.checks) {
    console.log(`${check.status}  ${check.id} — ${check.detail}`);
  }
  if (report.failures.length > 0) {
    for (const f of report.failures) {
      console.error(`  - ${f}`);
    }
  }
  const summaryLabel = report.track === "build" ? ` (${report.score}/${report.total})` : "";
  console.log(`score [${report.track}]: ${report.passed ? "PASS" : "FAIL"}${summaryLabel}`);
}

const opts = parseArgs(process.argv.slice(2));
if (opts.help) {
  console.log(USAGE);
  process.exit(0);
}
if (!opts.track) {
  usageExit("Missing required --track <build|extract|summary>");
}
if (opts.track === "build") {
  await runBuildTrack(opts);
} else if (opts.track === "extract") {
  runExtractTrack(opts);
} else if (opts.track === "summary") {
  runSummaryTrack(opts);
} else {
  usageExit(`Invalid --track "${opts.track}" (expected build, extract, or summary)`);
}
