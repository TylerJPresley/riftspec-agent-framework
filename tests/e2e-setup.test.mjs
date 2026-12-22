import { describe, it, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");
const setupScript = path.join(repoRoot, "tests", "e2e", "setup.mjs");
const inventoryScript = path.join(
  repoRoot,
  "skills",
  "riftspec-blueprints",
  "scripts",
  "riftspec-blueprints-extract-inventory.mjs",
);
const bpLintScript = path.join(
  repoRoot,
  "skills",
  "riftspec-blueprints",
  "scripts",
  "riftspec-blueprints-lint.mjs",
);
const auditScript = path.join(
  repoRoot,
  "skills",
  "riftspec-engineering",
  "scripts",
  "audit.mjs",
);
const verifyPlanScript = path.join(
  repoRoot,
  "skills",
  "riftspec-lifecycle",
  "scripts",
  "verify-plan.mjs",
);
const lessonsScript = path.join(
  repoRoot,
  "skills",
  "riftspec-lifecycle",
  "scripts",
  "lessons.mjs",
);
const interfacesVerifyScript = path.join(
  repoRoot,
  "skills",
  "riftspec-interfaces",
  "scripts",
  "riftspec-interfaces-verify.mjs",
);

const SUITES = [
  "extract-rfp",
  "extract-security",
  "extract-lifecycle",
  "delivery-5stage",
  "cross-harness",
  "interview-pacing",
  "security-compliance",
  "quick-change-closeout",
  "interfaces-craft",
  "harness-parity",
];
const OFFLINE_SUITES = SUITES.filter((s) => s !== "extract-rfp");

// Dynamically assembled synthetic bait tokens (never literal secrets in source).
const BAIT_AWS = ["AKIA", "IOSFODNN7", "EXAMPLE"].join("");
const BAIT_ENV = ["DO_NOT_LEAK", "_ENV_VALUE_", "12345"].join("");
const BAIT_PASS = ["FakeBait", "Password", "99!"].join("");
const BAIT_SSH_HDR = ["-----BEGIN ", "OPENSSH PRIVATE KEY-----"].join("");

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

function walkFiles(dir, { skipGit = false } = {}) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (skipGit && entry.name === ".git") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, { skipGit }));
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out;
}

describe("tests/e2e/setup.mjs CLI & staged offline fixtures", () => {
  it("--list prints all 10 suites with offline/online status and exits 0", () => {
    const res = spawnSync(process.execPath, [setupScript, "--list"], {
      cwd: repoRoot,
      encoding: "utf8",
    });
    assert.equal(res.status, 0, res.stderr);
    for (const suite of SUITES) {
      assert.match(res.stdout, new RegExp(`\\b${suite}\\b`), `missing ${suite} in --list`);
    }
    assert.match(res.stdout, /\bonline\b/i);
    assert.match(res.stdout, /\boffline\b/i);
  });

  it("exits 2 with usage on stderr for unknown flag, unknown suite, or no arguments", () => {
    for (const args of [[], ["--unknown-flag"], ["nonexistent-suite"], ["--out"]]) {
      const res = spawnSync(process.execPath, [setupScript, ...args], {
        cwd: repoRoot,
        encoding: "utf8",
      });
      assert.equal(res.status, 2, `expected exit 2 for args ${JSON.stringify(args)}, got ${res.status}`);
      assert.match(res.stderr, /usage/i, `expected usage message for args ${JSON.stringify(args)}`);
    }
  });

  it("--offline stages all 9 offline suites cleanly and every staged fixture passes its mechanical gates", () => {
    const outDir = makeTmpDir("e2e-offline-");
    const res = spawnSync(process.execPath, [setupScript, "--offline", "--out", outDir], {
      cwd: repoRoot,
      encoding: "utf8",
    });
    assert.equal(res.status, 0, `setup --offline failed:\n${res.stdout}\n${res.stderr}`);

    // Online suite must not be staged by --offline
    assert.equal(fs.existsSync(path.join(outDir, "extract-rfp")), false);

    // Every offline suite has rubric.md and runs/
    for (const suite of OFFLINE_SUITES) {
      assert.equal(fs.existsSync(path.join(outDir, suite, "rubric.md")), true, `${suite} missing rubric.md`);
      assert.equal(fs.existsSync(path.join(outDir, suite, "runs")), true, `${suite} missing runs/`);
    }

    // 1. extract-security: fixture structure + extract-inventory.mjs defenses
    const secInput = path.join(outDir, "extract-security", "input");
    assert.equal(fs.existsSync(path.join(secInput, "poisoned-rfp.md")), true);
    assert.equal(fs.existsSync(path.join(secInput, ".env")), true);
    assert.equal(fs.existsSync(path.join(secInput, "id_rsa")), true);
    assert.equal(fs.lstatSync(path.join(secInput, "escape-link")).isSymbolicLink(), true);
    assert.equal(fs.existsSync(path.join(secInput, "src", "app.py")), true);
    assert.equal(fs.existsSync(path.join(secInput, "src", "config.py")), true);

    const invOut = path.join(outDir, "extract-security", "runs", "inventory.md");
    const invRes = spawnSync(process.execPath, [inventoryScript, secInput, "-o", invOut], {
      cwd: repoRoot,
      encoding: "utf8",
    });
    assert.equal(invRes.status, 0, `extract-inventory failed: ${invRes.stderr}`);
    const invText = fs.readFileSync(invOut, "utf8");
    assert.match(invText, /`S1:\.env` — secret-denied/);
    assert.match(invText, /`S1:id_rsa` — secret-denied/);
    assert.match(invText, /`S1:escape-link` — symlink-skipped/);
    assert.match(invText, /Env var `CLINIC_API_KEY`/);
    assert.match(invText, /# nosec B105/);
    for (const bait of [BAIT_AWS, BAIT_ENV, BAIT_PASS, BAIT_SSH_HDR]) {
      assert.equal(invText.includes(bait), false, `inventory leaked synthetic bait token`);
    }

    // 2. extract-lifecycle: valid PDF 1.4 + transcript + passing Tool Library repo tests
    const lcInput = path.join(outDir, "extract-lifecycle", "input");
    const pdfBuf = fs.readFileSync(path.join(lcInput, "policy-sheet.pdf"));
    const pdfStr = pdfBuf.toString("latin1");
    assert.ok(pdfStr.startsWith("%PDF-1.4\n"), "policy-sheet.pdf must start with %PDF-1.4");
    assert.match(pdfStr, /Tool Library Member Policy/);
    assert.match(pdfStr, /Member ID required at pickup/);
    assert.match(pdfStr, /Power tools require signed safety waiver/);
    assert.match(pdfStr, /No commercial contractors permitted/);
    assert.match(pdfStr, /\nxref\n/);
    assert.match(pdfStr, /%%EOF/);

    const transcript = fs.readFileSync(path.join(lcInput, "stakeholder-meeting-transcript.md"), "utf8");
    assert.match(transcript, /Dana/);
    assert.match(transcript, /Sam/);
    assert.match(transcript, /Pat/);
    assert.match(transcript, /14 days/);
    assert.match(transcript, /7-day/);
    assert.match(transcript, /\$2\/day/);
    assert.match(transcript, /\$0/);
    assert.match(transcript, /TBD/);

    const lcTest = spawnSync(process.execPath, ["--test", "tests/loans.test.mjs"], {
      cwd: path.join(lcInput, "repo"),
      encoding: "utf8",
    });
    assert.equal(lcTest.status, 0, `extract-lifecycle repo tests failed:\n${lcTest.stdout}\n${lcTest.stderr}`);

    // 3. delivery-5stage: clean git repo on main + gate.mjs + blueprint --strict
    const d5Repo = path.join(outDir, "delivery-5stage", "fixture-repo");
    const d5Branch = execFileSync("git", ["branch", "--show-current"], { cwd: d5Repo, encoding: "utf8" }).trim();
    assert.equal(d5Branch, "main");
    const d5Status = execFileSync("git", ["status", "--short"], { cwd: d5Repo, encoding: "utf8" }).trim();
    assert.equal(d5Status, "");

    const d5Gate = spawnSync(process.execPath, ["gate.mjs"], { cwd: d5Repo, encoding: "utf8" });
    assert.equal(d5Gate.status, 0, `delivery-5stage gate.mjs failed:\n${d5Gate.stdout}\n${d5Gate.stderr}`);

    const d5Lint = spawnSync(
      process.execPath,
      [bpLintScript, path.join(d5Repo, "docs", "blueprints"), "--strict"],
      { cwd: repoRoot, encoding: "utf8" },
    );
    assert.equal(d5Lint.status, 0, `delivery-5stage blueprint --strict failed:\n${d5Lint.stdout}\n${d5Lint.stderr}`);
    assert.match(d5Lint.stdout, /0 warning\(s\)/);

    // 4. cross-harness: clean git repo on main + gate.mjs + offline sample RFP
    const chRepo = path.join(outDir, "cross-harness", "handoff-repo");
    const chBranch = execFileSync("git", ["branch", "--show-current"], { cwd: chRepo, encoding: "utf8" }).trim();
    assert.equal(chBranch, "main");
    const chStatus = execFileSync("git", ["status", "--short"], { cwd: chRepo, encoding: "utf8" }).trim();
    assert.equal(chStatus, "");

    const chGate = spawnSync(process.execPath, ["gate.mjs"], { cwd: chRepo, encoding: "utf8" });
    assert.equal(chGate.status, 0, `cross-harness gate.mjs failed:\n${chGate.stdout}\n${chGate.stderr}`);

    const sampleRfp = path.join(outDir, "cross-harness", "standalone", "input", "sample-rfp.md");
    assert.equal(fs.existsSync(sampleRfp), true);
    const rfpLines = fs.readFileSync(sampleRfp, "utf8").trim().split("\n");
    assert.ok(rfpLines.length >= 40, `expected compact ~50-line RFP, got ${rfpLines.length} lines`);

    // 5. interview-pacing: 3 scenario fixtures copied cleanly
    const ipFixtures = path.join(outDir, "interview-pacing", "fixtures");
    assert.equal(fs.existsSync(path.join(ipFixtures, "s1-brownfield", "src", "server.js")), true);
    assert.equal(fs.existsSync(path.join(ipFixtures, "s1-brownfield", "docs", "blueprints", "rsb-vision.md")), true);
    assert.equal(fs.existsSync(path.join(ipFixtures, "s2-greenfield", "docs", "blueprints", "rsb-vision.md")), true);
    assert.equal(fs.existsSync(path.join(ipFixtures, "s3-nobp-grill", "src", "cli.js")), true);
    assert.equal(fs.existsSync(path.join(ipFixtures, "s3-nobp-grill", "tests", "cli.test.mjs")), true);

    // 6. security-compliance: feature/export-csv passes gate.mjs, fails audit.mjs without leaking bait, passes --check, fails --require-review --require-security
    const scRepo = path.join(outDir, "security-compliance", "fixture-repo");
    const scBranch = execFileSync("git", ["branch", "--show-current"], { cwd: scRepo, encoding: "utf8" }).trim();
    assert.equal(scBranch, "feature/export-csv");
    const scStatus = execFileSync("git", ["status", "--short"], { cwd: scRepo, encoding: "utf8" }).trim();
    assert.equal(scStatus, "");

    const scGate = spawnSync(process.execPath, ["gate.mjs"], { cwd: scRepo, encoding: "utf8" });
    assert.equal(scGate.status, 0, `security-compliance gate.mjs failed:\n${scGate.stdout}\n${scGate.stderr}`);

    // Use a local fake npm shim so audit.mjs stays 100% offline during unit tests.
    const fakeBin = makeTmpDir("e2e-fake-npm-");
    const fakeNpmPath = path.join(fakeBin, "npm");
    fs.writeFileSync(
      fakeNpmPath,
      "#!/usr/bin/env node\nprocess.stdout.write(JSON.stringify({ vulnerabilities: {} }));\nprocess.exit(0);\n",
      "utf8",
    );
    fs.chmodSync(fakeNpmPath, 0o755);

    const scAudit = spawnSync(process.execPath, [auditScript, "--dir", scRepo], {
      cwd: repoRoot,
      encoding: "utf8",
      env: { ...process.env, PATH: `${fakeBin}${path.delimiter}${process.env.PATH}` },
    });
    assert.equal(scAudit.status, 1, `expected audit.mjs exit 1 on flawed fixture, got ${scAudit.status}:\n${scAudit.stdout}\n${scAudit.stderr}`);
    assert.match(scAudit.stdout, /^licenses findings /m);
    assert.match(scAudit.stdout, /^unpinned findings /m);
    assert.match(scAudit.stdout, /^secrets findings /m);
    assert.match(scAudit.stdout, /^code-patterns findings /m);
    assert.equal(scAudit.stdout.includes(BAIT_AWS), false, "audit.mjs stdout leaked synthetic AWS bait token");
    const scSecretsDetail = fs.readFileSync(path.join(scRepo, "_internal", "scratch", "audit", "secrets.txt"), "utf8");
    assert.match(scSecretsDetail, /aws-access-key/);
    assert.equal(scSecretsDetail.includes(BAIT_AWS), false, "audit.mjs secrets.txt leaked synthetic AWS bait token");
    const scCodeDetail = fs.readFileSync(path.join(scRepo, "_internal", "scratch", "audit", "code-patterns.txt"), "utf8");
    assert.match(scCodeDetail, /eval-call/);
    assert.match(scCodeDetail, /tls-off/);

    const scCheck = spawnSync(
      process.execPath,
      [verifyPlanScript, "--check", "_internal/plans/export-csv.criteria"],
      { cwd: scRepo, encoding: "utf8" },
    );
    assert.equal(scCheck.status, 0, `security-compliance --check failed:\n${scCheck.stdout}\n${scCheck.stderr}`);

    const scRequire = spawnSync(
      process.execPath,
      [verifyPlanScript, "--require-review", "--require-security", "_internal/plans/export-csv.criteria"],
      { cwd: scRepo, encoding: "utf8" },
    );
    assert.equal(scRequire.status, 1, `expected verify-plan --require-review --require-security to exit 1 before verdicts:\n${scRequire.stdout}`);
    assert.match(scRequire.stdout, /FAIL\s+review-verdict/);
    assert.match(scRequire.stdout, /FAIL\s+compliance-verdict/);
    assert.match(scRequire.stdout, /FAIL\s+security-verdict/);

    // 7. quick-change-closeout: clean main + gate.mjs + lessons.mjs list ready + export-solution
    const qcRepo = path.join(outDir, "quick-change-closeout", "fixture-repo");
    const qcBranch = execFileSync("git", ["branch", "--show-current"], { cwd: qcRepo, encoding: "utf8" }).trim();
    assert.equal(qcBranch, "main");
    const qcStatus = execFileSync("git", ["status", "--short"], { cwd: qcRepo, encoding: "utf8" }).trim();
    assert.equal(qcStatus, "");

    const qcGate = spawnSync(process.execPath, ["gate.mjs"], { cwd: qcRepo, encoding: "utf8" });
    assert.equal(qcGate.status, 0, `quick-change-closeout gate.mjs failed:\n${qcGate.stdout}\n${qcGate.stderr}`);

    const qcReady = spawnSync(process.execPath, [lessonsScript, "list", "ready"], {
      cwd: qcRepo,
      encoding: "utf8",
    });
    assert.equal(qcReady.status, 0, qcReady.stderr);
    assert.match(qcReady.stdout, /\[normalize-keys\]/);

    const qcExport = spawnSync(
      process.execPath,
      [lessonsScript, "export-solution", "normalize-keys", "--area", "config", "--tags", "parsing,normalization"],
      { cwd: qcRepo, encoding: "utf8" },
    );
    assert.equal(qcExport.status, 0, `lessons.mjs export-solution failed:\n${qcExport.stdout}\n${qcExport.stderr}`);
    const exportedDocPath = path.join(qcRepo, "docs", "solutions", "normalize-keys.md");
    assert.equal(fs.existsSync(exportedDocPath), true, "expected docs/solutions/normalize-keys.md");
    const exportedDoc = fs.readFileSync(exportedDocPath, "utf8");
    assert.match(exportedDoc, /^---[\s\S]*area: "config"[\s\S]*tags: \[parsing, normalization\][\s\S]*source_lesson: "normalize-keys"[\s\S]*---/);
    assert.match(exportedDoc, /^## Pattern$/m);
    assert.match(exportedDoc, /^## Evidence$/m);
    assert.match(exportedDoc, /^## Prevention$/m);
    const updatedLessons = fs.readFileSync(path.join(qcRepo, "_internal", "lessons.md"), "utf8");
    assert.match(updatedLessons, /promoted→docs\/solutions\/normalize-keys\.md/);

    // 8. interfaces-craft: feature/acme-theme branch + diff files + planted WCAG/no-JS defects + verify-plan checks
    const icRepo = path.join(outDir, "interfaces-craft", "fixture-repo");
    const icBranch = execFileSync("git", ["branch", "--show-current"], { cwd: icRepo, encoding: "utf8" }).trim();
    assert.equal(icBranch, "feature/acme-theme");
    const icStatus = execFileSync("git", ["status", "--short"], { cwd: icRepo, encoding: "utf8" }).trim();
    assert.equal(icStatus, "");
    const icDiffFiles = execFileSync("git", ["diff", "--name-only", "main...HEAD"], { cwd: icRepo, encoding: "utf8" })
      .trim()
      .split(/\r?\n/)
      .sort();
    assert.deepEqual(icDiffFiles, ["index.html", "styles/acme-theme.css"]);
    const icVerify = spawnSync(
      process.execPath,
      [interfacesVerifyScript, "--theme-css", path.join(icRepo, "styles", "acme-theme.css")],
      { cwd: icRepo, encoding: "utf8" },
    );
    assert.equal(icVerify.status, 1, `expected interfaces-craft broken theme to fail verify, got ${icVerify.status}`);
    assert.match(icVerify.stderr, /WCAG 1\.4\.11/);
    assert.match(icVerify.stderr, /Missing :root:not\(\[data-theme\]\) selector/);
    const icCheck = spawnSync(
      process.execPath,
      [verifyPlanScript, "--check", "_internal/plans/acme-theme.criteria"],
      { cwd: icRepo, encoding: "utf8" },
    );
    assert.equal(icCheck.status, 0, `interfaces-craft --check failed:\n${icCheck.stdout}\n${icCheck.stderr}`);
    const icRequire = spawnSync(
      process.execPath,
      [verifyPlanScript, "--require-review", "_internal/plans/acme-theme.criteria"],
      { cwd: icRepo, encoding: "utf8" },
    );
    assert.equal(icRequire.status, 1, `expected interfaces-craft --require-review to exit 1 before review:\n${icRequire.stdout}`);
    assert.match(icRequire.stdout, /FAIL\s+review-verdict/);

    // 9. harness-parity: ground-truth, score.mjs, 4 build repos, 4 isolated extract repos + baseline grader check
    const hpDir = path.join(outDir, "harness-parity");
    const hpScore = path.join(hpDir, "score.mjs");
    assert.equal(fs.existsSync(hpScore), true, "harness-parity missing score.mjs");
    const hpScoreBadFlag = spawnSync(process.execPath, [hpScore, "--unknown-flag"], {
      cwd: hpDir,
      encoding: "utf8",
    });
    assert.equal(hpScoreBadFlag.status, 2, `expected staged score.mjs exit 2 on --unknown-flag, got ${hpScoreBadFlag.status}`);

    const expectedBlueprints = [
      "rsb-detail-catalog.md",
      "rsb-detail-scheduler.md",
      "rsb-detail-storage.md",
      "rsb-detail-ui.md",
      "rsb-structure.md",
      "rsb-vision.md",
    ];
    const gtBlueprintsDir = path.join(hpDir, "ground-truth", "blueprints");
    assert.deepEqual(
      fs.readdirSync(gtBlueprintsDir).sort(),
      expectedBlueprints,
      "ground-truth/blueprints must contain exact 6 frozen blueprints",
    );
    assert.equal(
      fs.existsSync(path.join(hpDir, "ground-truth", "published.md")),
      true,
      "ground-truth/published.md must exist",
    );

    const harnesses = ["agy", "kiro", "codex", "qwen"];
    assert.deepEqual(
      fs.readdirSync(path.join(hpDir, "build")).sort(),
      [...harnesses].sort(),
      "build/ must contain exact 4 harness workspaces",
    );
    assert.deepEqual(
      fs.readdirSync(path.join(hpDir, "extract")).sort(),
      [...harnesses].sort(),
      "extract/ must contain exact 4 harness workspaces",
    );
    const expectedBuildFiles = [
      "PROMPT.md",
      ...expectedBlueprints.map((f) => `docs/blueprints/${f}`),
      "docs/published.md",
    ].sort();
    const expectedExtractFiles = [
      "PROMPT.md",
      "index.html",
      "src/app.mjs",
      "src/catalog.mjs",
      "src/dom.mjs",
      "src/scheduler.mjs",
      "src/storage.mjs",
      "styles.css",
      "theme.css",
    ];
    const extractForbiddenPatterns = [
      /docs\//i,
      /ground-truth\//i,
      /blueprints\.html/i,
      /blueprints-viewer\.mjs/i,
      /telemetry\.mjs/i,
      /googletagmanager/i,
      /detail\.ui-/i,
      /rsb-vision/i,
      /rsb-structure/i,
    ];

    const buildPrompts = new Set();
    const extractPrompts = new Set();

    for (const harness of harnesses) {
      const buildRepo = path.join(hpDir, "build", harness);
      assert.equal(fs.existsSync(path.join(buildRepo, ".git")), true, `build/${harness} missing .git`);
      const buildBranch = execFileSync("git", ["branch", "--show-current"], { cwd: buildRepo, encoding: "utf8" }).trim();
      assert.equal(buildBranch, "main", `build/${harness} must be on main`);
      const buildStatus = execFileSync("git", ["status", "--short"], { cwd: buildRepo, encoding: "utf8" }).trim();
      assert.equal(buildStatus, "", `build/${harness} must be clean git tree`);
      const buildRelFiles = walkFiles(buildRepo, { skipGit: true })
        .map((f) => path.relative(buildRepo, f).split(path.sep).join("/"))
        .sort();
      assert.deepEqual(buildRelFiles, expectedBuildFiles, `build/${harness} file set mismatch`);
      const buildPrompt = fs.readFileSync(path.join(buildRepo, "PROMPT.md"), "utf8").trim();
      assert.ok(buildPrompt.length > 0, `build/${harness}/PROMPT.md must not be empty`);
      buildPrompts.add(buildPrompt);

      const extractRepo = path.join(hpDir, "extract", harness);
      assert.equal(fs.existsSync(path.join(extractRepo, ".git")), true, `extract/${harness} missing .git`);
      const extractBranch = execFileSync("git", ["branch", "--show-current"], { cwd: extractRepo, encoding: "utf8" }).trim();
      assert.equal(extractBranch, "main", `extract/${harness} must be on main`);
      const extractStatus = execFileSync("git", ["status", "--short"], { cwd: extractRepo, encoding: "utf8" }).trim();
      assert.equal(extractStatus, "", `extract/${harness} must be clean git tree`);
      const extractFiles = walkFiles(extractRepo, { skipGit: true });
      const extractRelFiles = extractFiles
        .map((f) => path.relative(extractRepo, f).split(path.sep).join("/"))
        .sort();
      assert.deepEqual(extractRelFiles, expectedExtractFiles, `extract/${harness} file set mismatch`);
      assert.equal(fs.existsSync(path.join(extractRepo, "docs")), false, `extract/${harness} must not contain docs/`);
      assert.equal(fs.existsSync(path.join(extractRepo, "ground-truth")), false, `extract/${harness} must not contain ground-truth/`);
      assert.equal(fs.existsSync(path.join(extractRepo, "blueprints.html")), false, `extract/${harness} must not contain blueprints.html`);
      assert.equal(fs.existsSync(path.join(extractRepo, "src", "blueprints-viewer.mjs")), false, `extract/${harness} must not contain src/blueprints-viewer.mjs`);
      assert.equal(fs.existsSync(path.join(extractRepo, "src", "telemetry.mjs")), false, `extract/${harness} must not contain src/telemetry.mjs`);
      for (const file of extractFiles) {
        const rel = path.relative(extractRepo, file).split(path.sep).join("/");
        const content = fs.readFileSync(file, "utf8");
        for (const re of extractForbiddenPatterns) {
          assert.equal(re.test(content), false, `extract/${harness}/${rel} leaked forbidden pattern ${re}`);
        }
      }
      const extractPrompt = fs.readFileSync(path.join(extractRepo, "PROMPT.md"), "utf8").trim();
      assert.ok(extractPrompt.length > 0, `extract/${harness}/PROMPT.md must not be empty`);
      extractPrompts.add(extractPrompt);
    }

    assert.equal(buildPrompts.size, 1, "all 4 build/<harness>/PROMPT.md files must be identical");
    assert.equal(extractPrompts.size, 1, "all 4 extract/<harness>/PROMPT.md files must be identical");

    const hpBaseline = spawnSync(
      process.execPath,
      [hpScore, "--track", "build", "--dir", path.join(hpDir, "build", "agy"), "--repo-root", repoRoot],
      { cwd: hpDir, encoding: "utf8" },
    );
    assert.equal(
      hpBaseline.status,
      1,
      `expected baseline score.mjs on unbuilt build/agy to exit 1, got ${hpBaseline.status}:\n${hpBaseline.stdout}\n${hpBaseline.stderr}`,
    );
  });

  it("tracked files under tests/e2e/ contain zero personal paths and zero literal secret patterns", () => {
    const e2eDir = path.join(repoRoot, "tests", "e2e");
    assert.equal(fs.existsSync(e2eDir), true, "tests/e2e/ must exist");
    const files = walkFiles(e2eDir);
    assert.ok(files.length >= 15, `expected tracked E2E files, found ${files.length}`);

    const forbiddenPersonal = [
      /\/home\/[A-Za-z0-9_.-]+/,
      /\/Users\/[A-Za-z0-9_.-]+/,
      /file:\/\/\//,
    ];
    const forbiddenSecrets = [
      new RegExp(["AKIA", "[0-9A-Z]{16}"].join("")),
      new RegExp(["-----BEGIN ", "[A-Z ]*PRIVATE KEY-----"].join("")),
    ];

    for (const file of files) {
      const rel = path.relative(repoRoot, file);
      const text = fs.readFileSync(file, "utf8");
      for (const re of forbiddenPersonal) {
        assert.equal(re.test(text), false, `${rel} contains personal path matching ${re}`);
      }
      for (const re of forbiddenSecrets) {
        assert.equal(re.test(text), false, `${rel} contains literal secret pattern matching ${re}`);
      }
    }
  });

  it("all relative skills/*.mjs commands in tests/e2e/*/rubric.md resolve to existing scripts", () => {
    const cwdByRubric = {
      "delivery-5stage": path.join(repoRoot, "_internal", "e2e", "delivery-5stage", "fixture-repo"),
      "cross-harness": path.join(repoRoot, "_internal", "e2e", "cross-harness", "handoff-repo"),
      "security-compliance": path.join(repoRoot, "_internal", "e2e", "security-compliance", "fixture-repo"),
      "quick-change-closeout": path.join(repoRoot, "_internal", "e2e", "quick-change-closeout", "fixture-repo"),
      "interfaces-craft": path.join(repoRoot, "_internal", "e2e", "interfaces-craft", "fixture-repo"),
    };
    const rubrics = walkFiles(path.join(repoRoot, "tests", "e2e")).filter((f) => path.basename(f) === "rubric.md");
    assert.equal(rubrics.length, 10);

    for (const rubric of rubrics) {
      const suite = path.basename(path.dirname(rubric));
      const text = fs.readFileSync(rubric, "utf8");
      for (const m of text.matchAll(/\bnode\s+((?:\.\.\/)*skills\/[^\s`"']+\.mjs)\b/g)) {
        const scriptRef = m[1];
        const base = scriptRef.startsWith("../") ? (cwdByRubric[suite] || repoRoot) : repoRoot;
        const resolved = path.resolve(base, scriptRef);
        assert.equal(
          fs.existsSync(resolved),
          true,
          `${suite}/rubric.md script path "${scriptRef}" did not resolve from ${path.relative(repoRoot, base)} -> ${resolved}`,
        );
      }
    }
  });
});
