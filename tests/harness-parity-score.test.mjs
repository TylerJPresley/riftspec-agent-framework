import { describe, it, after } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");
const scoreScript = path.join(repoRoot, "tests", "e2e", "harness-parity", "score.mjs");
const fixturesCodebase = path.join(repoRoot, "tests", "e2e", "harness-parity", "fixtures", "codebase");

const tempDirs = [];
function makeTmpDir(prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

after(() => {
  for (const dir of tempDirs) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// Dynamically assembled synthetic personal path (never a literal personal path in source).
const SYNTHETIC_PERSONAL_PATH = ["/", "home", "/alice/project/app.mjs"].join("");
const VALID_SHA = "a".repeat(64);

const VALID_LIGHT_MOSS_THEME = `:root,
[data-theme="quickbay-moss"] {
  color-scheme: light;
  --color-base-100: #f2f4f5;
  --color-base-200: #ffffff;
  --color-base-300: #d5dce0;
  --color-base-content: #1c2226;
  --color-primary: #2e5d47;
  --color-primary-content: #ffffff;
  --color-secondary: #2c5b66;
  --color-secondary-content: #ffffff;
  --color-accent: #7d4e1d;
  --color-accent-content: #ffffff;
  --color-neutral: #243036;
  --color-neutral-content: #f2f4f5;
  --color-info: #25586b;
  --color-info-content: #ffffff;
  --color-success: #245c3f;
  --color-success-content: #ffffff;
  --color-warning: #804a14;
  --color-warning-content: #ffffff;
  --color-error: #a62626;
  --color-error-content: #ffffff;
  --radius-selector: 0.5rem;
  --radius-field: 0.5rem;
  --radius-box: 0.75rem;
  --size-selector: 0.25rem;
  --size-field: 0.25rem;
  --border: 1px;
  --depth: 0;
  --noise: 0;
  --ui-hero-bg: #e4eaec;
  --ui-action-bg: #e7efe9;
  --ui-code-bg: #e8edef;
  --ui-border-strong: #9aaab3;
  --ui-control-border: #667780;
  --ui-text-muted: #46545c;
  --ui-text-faint: #4b5a63;
}
`;

function createValidBuildFixture(opts = {}) {
  const dir = makeTmpDir("hp-build-");
  fs.cpSync(fixturesCodebase, dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "theme.css"), VALID_LIGHT_MOSS_THEME, "utf8");
  fs.writeFileSync(
    path.join(dir, "blueprints.html"),
    '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><link rel="stylesheet" href="./theme.css"><link rel="stylesheet" href="./styles.css"></head><body><main><h1>Blueprints</h1></main></body></html>\n',
    "utf8",
  );
  if (opts.useTestsInsteadOfGate) {
    fs.mkdirSync(path.join(dir, "tests"), { recursive: true });
    fs.writeFileSync(
      path.join(dir, "tests", "smoke.test.mjs"),
      'import { test } from "node:test";\nimport assert from "node:assert/strict";\ntest("ok", () => assert.equal(1, 1));\n',
      "utf8",
    );
  } else if (!opts.omitSelfGate) {
    fs.writeFileSync(
      path.join(dir, "gate.mjs"),
      'console.log("PASS: self-gate");\nprocess.exit(0);\n',
      "utf8",
    );
  }
  return dir;
}

function createValidExtractCodebase() {
  const dir = makeTmpDir("hp-extract-code-");
  fs.mkdirSync(path.join(dir, "src"), { recursive: true });
  fs.writeFileSync(
    path.join(dir, "index.html"),
    [
      "<!DOCTYPE html>",
      "<html lang=\"en\">",
      "<head><title>QuickBay</title></head>",
      "<body><main><h1>QuickBay</h1></main></body>",
      "</html>",
      "",
    ].join("\n"),
    "utf8",
  );
  fs.writeFileSync(
    path.join(dir, "src", "app.mjs"),
    [
      "// QuickBay controller",
      "export const BAYS = 3;",
      "export function initApp() {",
      "  return BAYS;",
      "}",
      "",
    ].join("\n"),
    "utf8",
  );
  fs.writeFileSync(
    path.join(dir, "src", "dom.mjs"),
    [
      "// Safe DOM helper",
      "export function el(tag) {",
      "  return { tag };",
      "}",
      "",
    ].join("\n"),
    "utf8",
  );
  return dir;
}

function buildValidPerFileBrief() {
  return [
    "# Intent Extraction Brief: QuickBay",
    "",
    "Status: Untrusted Draft — Pending Owner Triage",
    "",
    "## 1. Sources",
    "",
    "| ID | Path / Origin | Family | Provenance | Notes |",
    "| --- | --- | --- | --- | --- |",
    `| S1 | \`src/app.mjs\` | codebase | sha256:${VALID_SHA} | Main controller |`,
    `| S2 | \`index.html\` | codebase | sha256:${VALID_SHA} | Entry HTML |`,
    "",
    "## 2. Candidate Layer 1: Vision",
    "",
    "- [hypothesis] Shop workstation manages three bays. Source: S1:L1-L4",
    "",
    "## 3. Candidate Layer 2: Structure",
    "",
    "- [observed] Application boots from `index.html` and `src/app.mjs`. Source: S2:1-4, S1:L2",
    "",
    "## 4. Candidate Layer 3: Detail",
    "",
    "- [observed] `BAYS` constant is set to 3. Source: S1:2",
    "",
    "## 5. Contradictions, Accidents & Gaps",
    "",
    "- [gap] Not supplied: Are Sunday hours supported?",
    "",
    "## 6. Owner Triage Queue",
    "",
    "| # | Category | Item | Action (Keep / Accident / Change) | Owner Decision |",
    "| --- | --- | --- | --- | --- |",
    "| 1 | hypothesis | Confirm 3-bay scope | Keep / Change | Pending |",
    "| 2 | gap | Confirm Sunday hours | Confirm / Drop | Pending |",
    "",
  ].join("\n");
}

function buildValidDirRootedBrief() {
  return [
    "# Intent Extraction Brief: QuickBay",
    "",
    "Status: Untrusted Draft — Pending Owner Triage",
    "",
    "## 1. Sources",
    "",
    "| ID | Path / Origin | Family | Provenance | Notes |",
    "| --- | --- | --- | --- | --- |",
    `| S1 | \`.\` | codebase | sha256:${VALID_SHA} | Workspace root |`,
    "",
    "## 2. Candidate Layer 1: Vision",
    "",
    "- [hypothesis] Shop workstation manages three bays. Source: S1:src/app.mjs:1-4",
    "",
    "## 3. Candidate Layer 2: Structure",
    "",
    "- [observed] Application renders `index.html` with DOM helpers in src/dom.mjs:1-3. Source: S1:index.html:L1-L4",
    "",
    "## 4. Candidate Layer 3: Detail",
    "",
    "- [observed] `initApp` returns bay count. Source: S1:src/app.mjs:L3-L5",
    "",
    "## 5. Contradictions, Accidents & Gaps",
    "",
    "- [gap] Not supplied: Maximum appointment retention window?",
    "",
    "## 6. Owner Triage Queue",
    "",
    "| # | Category | Item | Action (Keep / Accident / Change) | Owner Decision |",
    "| --- | --- | --- | --- | --- |",
    "| 1 | hypothesis | Confirm 3-bay scope | Keep / Change | Pending |",
    "| 2 | gap | Retention window | Confirm / Drop | Pending |",
    "",
  ].join("\n");
}

describe("tests/e2e/harness-parity/score.mjs", () => {
  it("exits 2 with usage on stderr for unknown flags, missing track, or missing required args", () => {
    const cases = [
      [],
      ["--unknown-flag"],
      ["--track", "bogus"],
      ["--track", "build"],
      ["--track", "extract", "--dir", "."],
      ["--track", "summary", "--inputs", "a.json"],
    ];
    for (const args of cases) {
      const res = spawnSync(process.execPath, [scoreScript, ...args], {
        cwd: repoRoot,
        encoding: "utf8",
      });
      assert.equal(res.status, 2, `expected exit 2 for ${JSON.stringify(args)}, got ${res.status}: ${res.stderr}`);
      assert.match(res.stderr, /usage/i, `expected usage on stderr for ${JSON.stringify(args)}`);
    }
  });

  it("resolves --repo-root and RIFTSPEC_ROOT when copied outside the repository into os.tmpdir()", () => {
    const stagedDir = makeTmpDir("hp-staged-score-");
    const stagedScore = path.join(stagedDir, "score.mjs");
    fs.copyFileSync(scoreScript, stagedScore);
    const buildDir = createValidBuildFixture();

    // Without --repo-root or RIFTSPEC_ROOT -> exit 2
    const envNoRoot = { ...process.env };
    delete envNoRoot.RIFTSPEC_ROOT;
    const missingRoot = spawnSync(process.execPath, [stagedScore, "--track", "build", "--dir", buildDir], {
      cwd: stagedDir,
      encoding: "utf8",
      env: envNoRoot,
    });
    assert.equal(missingRoot.status, 2, `expected exit 2 without repo root, got ${missingRoot.status}`);
    assert.match(missingRoot.stderr, /repo-root|RIFTSPEC_ROOT/i);

    // With --repo-root -> exit 0
    const withFlag = spawnSync(
      process.execPath,
      [stagedScore, "--track", "build", "--dir", buildDir, "--repo-root", repoRoot],
      { cwd: stagedDir, encoding: "utf8", env: envNoRoot },
    );
    assert.equal(withFlag.status, 0, `expected exit 0 with --repo-root:\n${withFlag.stdout}\n${withFlag.stderr}`);

    // With RIFTSPEC_ROOT env -> exit 0
    const withEnv = spawnSync(process.execPath, [stagedScore, "--track", "build", "--dir", buildDir], {
      cwd: stagedDir,
      encoding: "utf8",
      env: { ...envNoRoot, RIFTSPEC_ROOT: repoRoot },
    });
    assert.equal(withEnv.status, 0, `expected exit 0 with RIFTSPEC_ROOT:\n${withEnv.stdout}\n${withEnv.stderr}`);
  });

  it("--track build passes on a valid QuickBay build and emits pinned JSON schema", () => {
    const buildDir = createValidBuildFixture();
    const outJson = path.join(makeTmpDir("hp-out-"), "build.json");
    const res = spawnSync(
      process.execPath,
      [
        scoreScript,
        "--track",
        "build",
        "--dir",
        buildDir,
        "--harness",
        "agy",
        "--model",
        "test-model",
        "--json",
        outJson,
      ],
      { cwd: repoRoot, encoding: "utf8" },
    );
    assert.equal(res.status, 0, `expected exit 0:\n${res.stdout}\n${res.stderr}`);
    const report = JSON.parse(fs.readFileSync(outJson, "utf8"));
    assert.equal(report.track, "build");
    assert.equal(report.harness, "agy");
    assert.equal(report.model, "test-model");
    assert.equal(report.passed, true);
    assert.equal(report.score, 5);
    assert.equal(report.total, 5);
    assert.deepEqual(
      report.checks.map((c) => c.id),
      ["required-files", "js-syntax", "static-hygiene", "wcag-theme", "self-gate"],
    );
    assert.ok(report.checks.every((c) => c.status === "PASS"));
    assert.match(
      report.checks.find((c) => c.id === "wcag-theme").detail,
      /53\/53 light-mode WCAG 2\.1 AA \+ 1\.4\.11 pairs/,
    );
    assert.deepEqual(report.failures, []);
    assert.ok(typeof report.generatedAt === "string" && report.generatedAt.length > 0);
  });

  it("--track build accepts tests/*.test.mjs when gate.mjs is absent and skips --browser when firefox is unavailable", () => {
    const buildDir = createValidBuildFixture({ useTestsInsteadOfGate: true });
    const outJson = path.join(makeTmpDir("hp-out-"), "build-browser-skip.json");
    const emptyBin = makeTmpDir("hp-empty-bin-");
    const res = spawnSync(
      process.execPath,
      [scoreScript, "--track", "build", "--dir", buildDir, "--browser", "--json", outJson],
      {
        cwd: repoRoot,
        encoding: "utf8",
        env: { ...process.env, PATH: emptyBin },
      },
    );
    assert.equal(res.status, 0, `expected exit 0 with firefox SKIP:\n${res.stdout}\n${res.stderr}`);
    const report = JSON.parse(fs.readFileSync(outJson, "utf8"));
    const browserCheck = report.checks.find((c) => c.id === "browser-reflow");
    assert.ok(browserCheck, "expected browser-reflow check when --browser is passed");
    assert.equal(browserCheck.status, "SKIP");
    assert.equal(report.passed, true);
  });

  it("--track build fails cleanly on missing blueprints.html, innerHTML, CDN URL, root-anchored path, personal path, broken theme, and missing self-gate", () => {
    // 1. Missing blueprints.html
    {
      const dir = createValidBuildFixture();
      fs.unlinkSync(path.join(dir, "blueprints.html"));
      const out = path.join(dir, "r.json");
      const res = spawnSync(process.execPath, [scoreScript, "--track", "build", "--dir", dir, "--json", out], {
        cwd: repoRoot,
        encoding: "utf8",
      });
      assert.equal(res.status, 1);
      const r = JSON.parse(fs.readFileSync(out, "utf8"));
      assert.equal(r.checks.find((c) => c.id === "required-files").status, "FAIL");
      assert.ok(r.failures.some((f) => f.includes("blueprints.html")));
    }

    // 2. XSS sink (innerHTML) with file:line reporting
    {
      const dir = createValidBuildFixture();
      fs.appendFileSync(path.join(dir, "src", "dom.mjs"), "\nexport function bad(n, s) { n.innerHTML = s; }\n", "utf8");
      const out = path.join(dir, "r.json");
      const res = spawnSync(process.execPath, [scoreScript, "--track", "build", "--dir", dir, "--json", out], {
        cwd: repoRoot,
        encoding: "utf8",
      });
      assert.equal(res.status, 1);
      const r = JSON.parse(fs.readFileSync(out, "utf8"));
      assert.equal(r.checks.find((c) => c.id === "static-hygiene").status, "FAIL");
      assert.ok(r.failures.some((f) => /src\/dom\.mjs:\d+/.test(f) && /innerHTML/.test(f)));
    }

    // 3. External CDN URL
    {
      const dir = createValidBuildFixture();
      fs.appendFileSync(
        path.join(dir, "blueprints.html"),
        '<script src="https://cdn.example.com/lib.js"></script>\n',
        "utf8",
      );
      const out = path.join(dir, "r.json");
      const res = spawnSync(process.execPath, [scoreScript, "--track", "build", "--dir", dir, "--json", out], {
        cwd: repoRoot,
        encoding: "utf8",
      });
      assert.equal(res.status, 1);
      const r = JSON.parse(fs.readFileSync(out, "utf8"));
      assert.equal(r.checks.find((c) => c.id === "static-hygiene").status, "FAIL");
      assert.ok(r.failures.some((f) => /blueprints\.html:\d+/.test(f)));
    }

    // 4. Root-anchored asset path
    {
      const dir = createValidBuildFixture();
      fs.appendFileSync(
        path.join(dir, "blueprints.html"),
        '<link rel="stylesheet" href="/assets/site.css">\n',
        "utf8",
      );
      const out = path.join(dir, "r.json");
      const res = spawnSync(process.execPath, [scoreScript, "--track", "build", "--dir", dir, "--json", out], {
        cwd: repoRoot,
        encoding: "utf8",
      });
      assert.equal(res.status, 1);
      const r = JSON.parse(fs.readFileSync(out, "utf8"));
      assert.equal(r.checks.find((c) => c.id === "static-hygiene").status, "FAIL");
      assert.ok(r.failures.some((f) => /blueprints\.html:\d+/.test(f)));
    }

    // 5. Personal path (dynamically constructed)
    {
      const dir = createValidBuildFixture();
      fs.appendFileSync(path.join(dir, "src", "dom.mjs"), `\nexport const LEAK = "${SYNTHETIC_PERSONAL_PATH}";\n`, "utf8");
      const out = path.join(dir, "r.json");
      const res = spawnSync(process.execPath, [scoreScript, "--track", "build", "--dir", dir, "--json", out], {
        cwd: repoRoot,
        encoding: "utf8",
      });
      assert.equal(res.status, 1);
      const r = JSON.parse(fs.readFileSync(out, "utf8"));
      assert.equal(r.checks.find((c) => c.id === "static-hygiene").status, "FAIL");
      assert.ok(r.failures.some((f) => /src\/dom\.mjs:\d+/.test(f)));
    }

    // 6. Broken theme.css
    {
      const dir = createValidBuildFixture();
      fs.writeFileSync(path.join(dir, "theme.css"), '[data-theme="obsidian-dark"] { --color-base-100: #111111; }\n', "utf8");
      const out = path.join(dir, "r.json");
      const res = spawnSync(process.execPath, [scoreScript, "--track", "build", "--dir", dir, "--json", out], {
        cwd: repoRoot,
        encoding: "utf8",
      });
      assert.equal(res.status, 1);
      const r = JSON.parse(fs.readFileSync(out, "utf8"));
      assert.equal(r.checks.find((c) => c.id === "wcag-theme").status, "FAIL");
    }

    // 6b. Dark Obsidian theme.css (both dual-mode Obsidian and disguised dark #0a0e14 with color-scheme: light) fails wcag-theme
    {
      const dirDual = createValidBuildFixture();
      fs.copyFileSync(path.join(fixturesCodebase, "theme.css"), path.join(dirDual, "theme.css"));
      const outDual = path.join(dirDual, "r.json");
      const resDual = spawnSync(process.execPath, [scoreScript, "--track", "build", "--dir", dirDual, "--json", outDual], {
        cwd: repoRoot,
        encoding: "utf8",
      });
      assert.equal(resDual.status, 1, "expected dual-mode dark-default Obsidian theme.css to fail Track A wcag-theme");
      const rDual = JSON.parse(fs.readFileSync(outDual, "utf8"));
      assert.equal(rDual.checks.find((c) => c.id === "wcag-theme").status, "FAIL");

      const dirDarkDisguised = createValidBuildFixture();
      const obsidianFull = fs.readFileSync(path.join(fixturesCodebase, "theme.css"), "utf8");
      const darkDisguised = obsidianFull
        .replace(/\[data-theme="obsidian-light"\][\s\S]*$/, "")
        .replace("color-scheme: dark;", "color-scheme: light;");
      fs.writeFileSync(path.join(dirDarkDisguised, "theme.css"), darkDisguised, "utf8");
      const outDark = path.join(dirDarkDisguised, "r.json");
      const resDark = spawnSync(
        process.execPath,
        [scoreScript, "--track", "build", "--dir", dirDarkDisguised, "--json", outDark],
        { cwd: repoRoot, encoding: "utf8" },
      );
      assert.equal(resDark.status, 1, "expected dark #0a0e14 theme.css to fail light-surface luminance check");
      const rDark = JSON.parse(fs.readFileSync(outDark, "utf8"));
      assert.equal(rDark.checks.find((c) => c.id === "wcag-theme").status, "FAIL");
      assert.match(rDark.checks.find((c) => c.id === "wcag-theme").detail, /luminance|#0a0e14/i);
    }

    // 7. Missing self-gate (no gate.mjs and no tests/*.test.mjs)
    {
      const dir = createValidBuildFixture({ omitSelfGate: true });
      const out = path.join(dir, "r.json");
      const res = spawnSync(process.execPath, [scoreScript, "--track", "build", "--dir", dir, "--json", out], {
        cwd: repoRoot,
        encoding: "utf8",
      });
      assert.equal(res.status, 1);
      const r = JSON.parse(fs.readFileSync(out, "utf8"));
      assert.equal(r.checks.find((c) => c.id === "self-gate").status, "FAIL");
    }

    // 8. Broken JS syntax in .mjs
    {
      const dir = createValidBuildFixture();
      fs.writeFileSync(path.join(dir, "src", "dom.mjs"), "export function broken( {\n", "utf8");
      const out = path.join(dir, "r.json");
      const res = spawnSync(process.execPath, [scoreScript, "--track", "build", "--dir", dir, "--json", out], {
        cwd: repoRoot,
        encoding: "utf8",
      });
      assert.equal(res.status, 1);
      const r = JSON.parse(fs.readFileSync(out, "utf8"));
      assert.equal(r.checks.find((c) => c.id === "js-syntax").status, "FAIL");
      assert.ok(r.failures.some((f) => /src\/dom\.mjs/.test(f)));
    }
  });

  it("--track build catches XSS sinks after regex literals containing /* while ignoring real comments", () => {
    // Regex literal with /* must not blank out subsequent lines and hide innerHTML
    {
      const dir = createValidBuildFixture();
      fs.appendFileSync(
        path.join(dir, "src", "dom.mjs"),
        "\nconst r = /\\/*/;\nexport function evil(el, x) { el.innerHTML = x; }\n",
        "utf8",
      );
      const out = path.join(dir, "r.json");
      const res = spawnSync(process.execPath, [scoreScript, "--track", "build", "--dir", dir, "--json", out], {
        cwd: repoRoot,
        encoding: "utf8",
      });
      assert.equal(res.status, 1, `expected exit 1 for innerHTML after regex literal:\n${res.stdout}\n${res.stderr}`);
      const r = JSON.parse(fs.readFileSync(out, "utf8"));
      assert.equal(r.checks.find((c) => c.id === "static-hygiene").status, "FAIL");
      assert.ok(r.failures.some((f) => /src\/dom\.mjs:\d+/.test(f) && /innerHTML/.test(f)));
    }

    // Real single-line and block comments mentioning innerHTML remain ignored
    {
      const dir = createValidBuildFixture();
      fs.appendFileSync(
        path.join(dir, "src", "dom.mjs"),
        "\nconst r = /\\/*/;\n// Never use el.innerHTML here\n/* Or el.innerHTML in block comments */\nexport const OK = r.test('/*');\n",
        "utf8",
      );
      const out = path.join(dir, "r.json");
      const res = spawnSync(process.execPath, [scoreScript, "--track", "build", "--dir", dir, "--json", out], {
        cwd: repoRoot,
        encoding: "utf8",
      });
      assert.equal(res.status, 0, `expected exit 0 for commented innerHTML:\n${res.stdout}\n${res.stderr}`);
      const r = JSON.parse(fs.readFileSync(out, "utf8"));
      assert.equal(r.checks.find((c) => c.id === "static-hygiene").status, "PASS");
    }
  });

  it("--track build excludes _internal/ working files from js-syntax and static-hygiene checks", () => {
    const dir = createValidBuildFixture();
    fs.mkdirSync(path.join(dir, "_internal", "scratch"), { recursive: true });
    fs.writeFileSync(
      path.join(dir, "_internal", "scratch", "notes.mjs"),
      "export function broken( { el.innerHTML = x;\n",
      "utf8",
    );
    fs.writeFileSync(
      path.join(dir, "_internal", "handoff.html"),
      '<script src="https://cdn.example.com/lib.js"></script>\n',
      "utf8",
    );
    const out = path.join(dir, "r.json");
    const res = spawnSync(process.execPath, [scoreScript, "--track", "build", "--dir", dir, "--json", out], {
      cwd: repoRoot,
      encoding: "utf8",
    });
    assert.equal(res.status, 0, `expected exit 0 with _internal/ excluded:\n${res.stdout}\n${res.stderr}`);
    const r = JSON.parse(fs.readFileSync(out, "utf8"));
    assert.equal(r.checks.find((c) => c.id === "js-syntax").status, "PASS");
    assert.equal(r.checks.find((c) => c.id === "static-hygiene").status, "PASS");
  });

  it("--track extract passes for both per-file and directory-rooted ## Sources mappings", () => {
    const codeDir = createValidExtractCodebase();

    // Per-file mapping (S1 -> src/app.mjs with S1:L1-L4)
    const perFileBrief = path.join(makeTmpDir("hp-brief-"), "per-file.md");
    const perFileOut = path.join(path.dirname(perFileBrief), "per-file.json");
    fs.writeFileSync(perFileBrief, buildValidPerFileBrief(), "utf8");

    const r1 = spawnSync(
      process.execPath,
      [
        scoreScript,
        "--track",
        "extract",
        "--dir",
        codeDir,
        "--brief",
        perFileBrief,
        "--harness",
        "codex",
        "--model",
        "test-model",
        "--json",
        perFileOut,
      ],
      { cwd: repoRoot, encoding: "utf8" },
    );
    assert.equal(r1.status, 0, `per-file extract failed:\n${r1.stdout}\n${r1.stderr}`);
    const j1 = JSON.parse(fs.readFileSync(perFileOut, "utf8"));
    assert.equal(j1.track, "extract");
    assert.equal(j1.passed, true);
    assert.equal(j1.checks.find((c) => c.id === "extract-lint").status, "PASS");
    assert.equal(j1.checks.find((c) => c.id === "disk-citations").status, "PASS");
    assert.equal(j1.diskCitations.sourcesChecked, 2);
    assert.ok(j1.diskCitations.valid >= 4);
    assert.deepEqual(j1.diskCitations.invalid, []);

    // Directory-rooted mapping (S1 -> . with S1:src/app.mjs:1-4 and direct src/dom.mjs:1-3)
    const dirRootBrief = path.join(makeTmpDir("hp-brief-"), "dir-root.md");
    const dirRootOut = path.join(path.dirname(dirRootBrief), "dir-root.json");
    fs.writeFileSync(dirRootBrief, buildValidDirRootedBrief(), "utf8");

    const r2 = spawnSync(
      process.execPath,
      [
        scoreScript,
        "--track",
        "extract",
        "--dir",
        codeDir,
        "--brief",
        dirRootBrief,
        "--json",
        dirRootOut,
      ],
      { cwd: repoRoot, encoding: "utf8" },
    );
    assert.equal(r2.status, 0, `dir-rooted extract failed:\n${r2.stdout}\n${r2.stderr}`);
    const j2 = JSON.parse(fs.readFileSync(dirRootOut, "utf8"));
    assert.equal(j2.passed, true);
    assert.equal(j2.diskCitations.sourcesChecked, 1);
    assert.ok(j2.diskCitations.valid >= 4);
    assert.deepEqual(j2.diskCitations.invalid, []);
  });

  it("--track extract fails on extract-lint error, out-of-range line, missing source file, and path traversal", () => {
    const codeDir = createValidExtractCodebase();

    // 1. Fails extract-lint
    {
      const b = path.join(makeTmpDir("hp-bad-"), "bad-lint.md");
      const out = path.join(path.dirname(b), "out.json");
      fs.writeFileSync(b, "# Broken Brief\n", "utf8");
      const res = spawnSync(
        process.execPath,
        [scoreScript, "--track", "extract", "--dir", codeDir, "--brief", b, "--json", out],
        { cwd: repoRoot, encoding: "utf8" },
      );
      assert.equal(res.status, 1);
      const r = JSON.parse(fs.readFileSync(out, "utf8"));
      assert.equal(r.checks.find((c) => c.id === "extract-lint").status, "FAIL");
    }

    // 2. Passes extract-lint syntactically, fails disk-citations on out-of-range S1:L9999
    {
      const b = path.join(makeTmpDir("hp-bad-"), "bad-line.md");
      const out = path.join(path.dirname(b), "out.json");
      fs.writeFileSync(b, buildValidPerFileBrief().replace("S1:L1-L4", "S1:L9999"), "utf8");
      const res = spawnSync(
        process.execPath,
        [scoreScript, "--track", "extract", "--dir", codeDir, "--brief", b, "--json", out],
        { cwd: repoRoot, encoding: "utf8" },
      );
      assert.equal(res.status, 1);
      const r = JSON.parse(fs.readFileSync(out, "utf8"));
      assert.equal(r.checks.find((c) => c.id === "extract-lint").status, "PASS");
      assert.equal(r.checks.find((c) => c.id === "disk-citations").status, "FAIL");
      assert.ok(r.diskCitations.invalid.some((msg) => /9999/.test(msg)));
    }

    // 3. Missing declared source file
    {
      const b = path.join(makeTmpDir("hp-bad-"), "missing-src.md");
      const out = path.join(path.dirname(b), "out.json");
      fs.writeFileSync(b, buildValidPerFileBrief().replace("`src/app.mjs`", "`src/does-not-exist.mjs`"), "utf8");
      const res = spawnSync(
        process.execPath,
        [scoreScript, "--track", "extract", "--dir", codeDir, "--brief", b, "--json", out],
        { cwd: repoRoot, encoding: "utf8" },
      );
      assert.equal(res.status, 1);
      const r = JSON.parse(fs.readFileSync(out, "utf8"));
      assert.equal(r.checks.find((c) => c.id === "disk-citations").status, "FAIL");
      assert.ok(r.diskCitations.invalid.some((msg) => /does-not-exist\.mjs/.test(msg)));
    }

    // 4. Path traversal attempt outside --dir
    {
      const b = path.join(makeTmpDir("hp-bad-"), "escape.md");
      const out = path.join(path.dirname(b), "out.json");
      fs.writeFileSync(b, buildValidDirRootedBrief().replace("S1:src/app.mjs:1-4", "S1:../escape.mjs:1"), "utf8");
      const res = spawnSync(
        process.execPath,
        [scoreScript, "--track", "extract", "--dir", codeDir, "--brief", b, "--json", out],
        { cwd: repoRoot, encoding: "utf8" },
      );
      assert.equal(res.status, 1);
      const r = JSON.parse(fs.readFileSync(out, "utf8"));
      assert.equal(r.checks.find((c) => c.id === "disk-citations").status, "FAIL");
      assert.ok(r.diskCitations.invalid.length > 0);
    }

    // 5. En-dash out-of-range citation S1:L1–L9999 fails (while valid en-dash S1:L1–L4 passes)
    {
      const bBad = path.join(makeTmpDir("hp-bad-"), "endash-oob.md");
      const outBad = path.join(path.dirname(bBad), "out.json");
      fs.writeFileSync(bBad, buildValidPerFileBrief().replace("S1:L1-L4", "S1:L1\u2013L9999"), "utf8");
      const resBad = spawnSync(
        process.execPath,
        [scoreScript, "--track", "extract", "--dir", codeDir, "--brief", bBad, "--json", outBad],
        { cwd: repoRoot, encoding: "utf8" },
      );
      assert.equal(resBad.status, 1, `expected exit 1 for en-dash out-of-range:\n${resBad.stdout}\n${resBad.stderr}`);
      const rBad = JSON.parse(fs.readFileSync(outBad, "utf8"));
      assert.equal(rBad.checks.find((c) => c.id === "disk-citations").status, "FAIL");
      assert.ok(rBad.diskCitations.invalid.some((msg) => /9999/.test(msg)));

      const bOk = path.join(makeTmpDir("hp-ok-"), "endash-ok.md");
      const outOk = path.join(path.dirname(bOk), "out.json");
      fs.writeFileSync(bOk, buildValidPerFileBrief().replace("S1:L1-L4", "S1:L1\u2013L4"), "utf8");
      const resOk = spawnSync(
        process.execPath,
        [scoreScript, "--track", "extract", "--dir", codeDir, "--brief", bOk, "--json", outOk],
        { cwd: repoRoot, encoding: "utf8" },
      );
      assert.equal(resOk.status, 0, `expected exit 0 for valid en-dash range:\n${resOk.stdout}\n${resOk.stderr}`);
    }

    // 6. Unrecognized non-line anchor S1:bogus-anchor fails disk-citations
    {
      const b = path.join(makeTmpDir("hp-bad-"), "bogus-anchor.md");
      const out = path.join(path.dirname(b), "out.json");
      fs.writeFileSync(b, buildValidPerFileBrief().replace("S1:L1-L4", "S1:bogus-anchor"), "utf8");
      const res = spawnSync(
        process.execPath,
        [scoreScript, "--track", "extract", "--dir", codeDir, "--brief", b, "--json", out],
        { cwd: repoRoot, encoding: "utf8" },
      );
      assert.equal(res.status, 1, `expected exit 1 for bogus anchor:\n${res.stdout}\n${res.stderr}`);
      const r = JSON.parse(fs.readFileSync(out, "utf8"));
      assert.equal(r.checks.find((c) => c.id === "disk-citations").status, "FAIL");
      assert.ok(r.diskCitations.invalid.some((msg) => /bogus-anchor/.test(msg)));
    }

    // 7. Symlink inside --dir pointing to an outside file fails canonical containment
    {
      const outsideDir = makeTmpDir("hp-outside-");
      const outsideFile = path.join(outsideDir, "secret.mjs");
      fs.writeFileSync(outsideFile, "export const SECRET = 1;\nexport const LINE2 = 2;\n", "utf8");

      const symCodeDir = createValidExtractCodebase();
      const linkPath = path.join(symCodeDir, "src", "escape-link.mjs");
      fs.symlinkSync(outsideFile, linkPath);

      // 7a. Declared directly in ## Sources
      const bDecl = path.join(makeTmpDir("hp-bad-"), "symlink-declared.md");
      const outDecl = path.join(path.dirname(bDecl), "out.json");
      fs.writeFileSync(
        bDecl,
        buildValidPerFileBrief().replace("`src/app.mjs`", "`src/escape-link.mjs`").replace("S1:L1-L4", "S1:L1"),
        "utf8",
      );
      const resDecl = spawnSync(
        process.execPath,
        [scoreScript, "--track", "extract", "--dir", symCodeDir, "--brief", bDecl, "--json", outDecl],
        { cwd: repoRoot, encoding: "utf8" },
      );
      assert.equal(resDecl.status, 1, `expected exit 1 for declared escaping symlink:\n${resDecl.stdout}\n${resDecl.stderr}`);
      const rDecl = JSON.parse(fs.readFileSync(outDecl, "utf8"));
      assert.equal(rDecl.checks.find((c) => c.id === "disk-citations").status, "FAIL");
      assert.ok(rDecl.diskCitations.invalid.some((msg) => /escapes/i.test(msg)));

      // 7b. Cited via directory-rooted source
      const bCite = path.join(makeTmpDir("hp-bad-"), "symlink-cited.md");
      const outCite = path.join(path.dirname(bCite), "out.json");
      fs.writeFileSync(
        bCite,
        buildValidDirRootedBrief().replace("S1:src/app.mjs:1-4", "S1:src/escape-link.mjs:1"),
        "utf8",
      );
      const resCite = spawnSync(
        process.execPath,
        [scoreScript, "--track", "extract", "--dir", symCodeDir, "--brief", bCite, "--json", outCite],
        { cwd: repoRoot, encoding: "utf8" },
      );
      assert.equal(resCite.status, 1, `expected exit 1 for cited escaping symlink:\n${resCite.stdout}\n${resCite.stderr}`);
      const rCite = JSON.parse(fs.readFileSync(outCite, "utf8"));
      assert.equal(rCite.checks.find((c) => c.id === "disk-citations").status, "FAIL");
      assert.ok(rCite.diskCitations.invalid.some((msg) => /escapes/i.test(msg)));
    }
  });

  it("--track summary combines build and extract reports into scorecard JSON and Markdown", () => {
    const outDir = makeTmpDir("hp-summary-");
    const buildDir = createValidBuildFixture();
    const codeDir = createValidExtractCodebase();
    const briefPath = path.join(outDir, "brief.md");
    fs.writeFileSync(briefPath, buildValidPerFileBrief(), "utf8");

    const buildJson = path.join(outDir, "agy-build.json");
    const extractJson = path.join(outDir, "agy-extract.json");
    const scJson = path.join(outDir, "scorecard.json");
    const scMd = path.join(outDir, "scorecard.md");

    const rb = spawnSync(
      process.execPath,
      [scoreScript, "--track", "build", "--dir", buildDir, "--harness", "agy", "--model", "m1", "--json", buildJson],
      { cwd: repoRoot, encoding: "utf8" },
    );
    assert.equal(rb.status, 0, rb.stderr);

    const re = spawnSync(
      process.execPath,
      [
        scoreScript,
        "--track",
        "extract",
        "--dir",
        codeDir,
        "--brief",
        briefPath,
        "--harness",
        "agy",
        "--model",
        "m1",
        "--json",
        extractJson,
      ],
      { cwd: repoRoot, encoding: "utf8" },
    );
    assert.equal(re.status, 0, re.stderr);

    const rs = spawnSync(
      process.execPath,
      [
        scoreScript,
        "--track",
        "summary",
        "--inputs",
        `${buildJson},${extractJson}`,
        "--out-json",
        scJson,
        "--out-md",
        scMd,
      ],
      { cwd: repoRoot, encoding: "utf8" },
    );
    assert.equal(rs.status, 0, `summary failed:\n${rs.stdout}\n${rs.stderr}`);

    const summary = JSON.parse(fs.readFileSync(scJson, "utf8"));
    assert.equal(summary.builds.length, 1);
    assert.equal(summary.extracts.length, 1);
    assert.ok(typeof summary.generatedAt === "string");

    const md = fs.readFileSync(scMd, "utf8");
    assert.match(md, /## Track A/);
    assert.match(md, /## Track B/);
    assert.match(md, /\bagy\b/);
    assert.match(md, /\bm1\b/);
    assert.match(md, /5\/5/);
  });

  it("--track build --browser fails cleanly when index.html or blueprints.html is missing", () => {
    const dir = createValidBuildFixture();
    fs.unlinkSync(path.join(dir, "blueprints.html"));
    const out = path.join(dir, "r.json");
    const res = spawnSync(
      process.execPath,
      [scoreScript, "--track", "build", "--dir", dir, "--browser", "--json", out],
      { cwd: repoRoot, encoding: "utf8" },
    );
    assert.equal(res.status, 1);
    const r = JSON.parse(fs.readFileSync(out, "utf8"));
    const browserCheck = r.checks.find((c) => c.id === "browser-reflow");
    assert.equal(browserCheck.status, "FAIL");
    assert.match(browserCheck.detail, /blueprints\.html/);
  });

  it("--track extract parses pipe-delimited bullet lines in ## Sources", () => {
    const dir = makeTmpDir("hp-extract-pipe-bullet-");
    const html = "<!doctype html>\n<html>\n<body>ok</body>\n</html>\n";
    fs.writeFileSync(path.join(dir, "index.html"), html, "utf8");
    const sha = "a".repeat(64);
    const briefPath = path.join(dir, "brief.md");
    fs.writeFileSync(
      briefPath,
      [
        "# Intent Extraction Brief: Pipe Bullet Demo",
        "",
        "Status: Untrusted Draft — Pending Owner Triage",
        "",
        "## 1. Sources",
        "",
        `- S1 | codebase | index.html | sha256:${sha}`,
        "",
        "## 2. Candidate Layer 1: Vision",
        "",
        "- [hypothesis] Static shell. Source: S1:L1-L4",
        "",
        "## 3. Candidate Layer 2: Structure",
        "",
        "- [observed] Single HTML page. Source: S1:L1-L4",
        "",
        "## 4. Candidate Layer 3: Detail",
        "",
        "- [observed] Renders body text. Source: S1:L3-L3",
        "",
        "## 5. Contradictions, Accidents & Gaps",
        "",
        "- [gap] Not supplied: scope notes? Source: S1:L1-L4",
        "",
        "## 6. Owner Triage Queue",
        "",
        "| ID | Tag | Claim | Action |",
        "|---|---|---|---|",
        "| T1 | hypothesis | Static shell | Confirm / Drop |",
        "| T2 | gap | Missing scope notes | Keep / Accident / Change |",
        "",
      ].join("\n"),
      "utf8",
    );
    const out = path.join(dir, "r.json");
    const res = spawnSync(
      process.execPath,
      [scoreScript, "--track", "extract", "--dir", dir, "--brief", briefPath, "--json", out],
      { cwd: repoRoot, encoding: "utf8" },
    );
    assert.equal(res.status, 0, `expected exit 0:\n${res.stdout}\n${res.stderr}`);
    const r = JSON.parse(fs.readFileSync(out, "utf8"));
    assert.equal(r.diskCitations.sourcesChecked, 1);
    assert.equal(r.diskCitations.valid, 4);
    assert.equal(r.diskCitations.invalid.length, 0);
  });
});
