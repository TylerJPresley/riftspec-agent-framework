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

const SUITES = [
  "extract-rfp",
  "extract-security",
  "extract-lifecycle",
  "delivery-5stage",
  "cross-harness",
  "interview-pacing",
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

function walkFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full));
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out;
}

describe("tests/e2e/setup.mjs CLI & staged offline fixtures", () => {
  it("--list prints all 6 suites with offline/online status and exits 0", () => {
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

  it("--offline stages all 5 offline suites cleanly and every staged fixture passes its mechanical gates", () => {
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
    };
    const rubrics = walkFiles(path.join(repoRoot, "tests", "e2e")).filter((f) => path.basename(f) === "rubric.md");
    assert.equal(rubrics.length, 6);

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
