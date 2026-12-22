// SPDX-License-Identifier: MIT
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SKILL_DIR = path.join(ROOT, "skills", "riftspec-interfaces");

const tempDirs = [];
function makeTempDir(prefix = "riftspec-interfaces-test-") {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

function runVerify(args = []) {
  const script = path.join(SKILL_DIR, "scripts", "riftspec-interfaces-verify.mjs");
  try {
    const stdout = execFileSync(process.execPath, [script, ...args], {
      cwd: ROOT,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    return { status: 0, stdout, stderr: "" };
  } catch (err) {
    return {
      status: err.status ?? 1,
      stdout: err.stdout?.toString("utf8") ?? "",
      stderr: err.stderr?.toString("utf8") ?? "",
    };
  }
}

after(() => {
  for (const d of tempDirs) {
    fs.rmSync(d, { recursive: true, force: true });
  }
});

describe("riftspec-interfaces-verify.mjs", () => {
  it("passes cleanly on skills/riftspec-interfaces", () => {
    const res = runVerify();
    assert.equal(res.status, 0, res.stderr + res.stdout);
    assert.match(res.stdout, /0 orphans/);
    assert.match(res.stdout, /106 pairs across dark \+ light/);
    assert.match(res.stdout, /ALL CHECKS PASSED/);
  });

  it("prints structured help (exit 0), version (exit 0), and rejects bad/missing flags (exit 2)", () => {
    const help = runVerify(["--help"]);
    assert.equal(help.status, 0);
    assert.match(help.stdout, /Usage: node riftspec-interfaces-verify\.mjs/);
    assert.match(help.stdout, /Exit codes:/);

    const ver = runVerify(["--version"]);
    assert.equal(ver.status, 0);
    assert.match(ver.stdout, /^riftspec-interfaces \d+\.\d+\.\d+/);

    const bad = runVerify(["--bogus"]);
    assert.equal(bad.status, 2);
    assert.match(bad.stderr, /Unknown argument/);
    assert.match(bad.stderr, /--help/);

    const missingVal = runVerify(["--skill-root", "--help"]);
    assert.equal(missingVal.status, 2);
    assert.match(missingVal.stderr, /requires a directory path/);

    const missingTheme = runVerify(["--theme-css"]);
    assert.equal(missingTheme.status, 2);
    assert.match(missingTheme.stderr, /--theme-css requires a file path/);

    const trailingBogus = runVerify(["--version", "--bogus"]);
    assert.equal(trailingBogus.status, 2);
    assert.match(trailingBogus.stderr, /Unknown argument/);
  });

  it("includes manual [data-motion=\"paused\"] rules in assets/foundation.css", () => {
    const css = fs.readFileSync(path.join(SKILL_DIR, "assets", "foundation.css"), "utf8");
    assert.match(css, /\[data-motion="paused"\]\s+\.ui-beacon/);
    assert.match(css, /\[data-motion="paused"\]\s+\.svg-dash-flow/);
    assert.match(css, /\[data-motion="paused"\]\s+\.svg-flow-pulse/);
  });

  it("fails hard on non-hex / NaN color values instead of silently passing", () => {
    const tmp = makeTempDir();
    const orig = fs.readFileSync(
      path.join(SKILL_DIR, "assets", "obsidian-daisyui-theme.css"),
      "utf8"
    );
    const broken = orig.replace("--ui-text-faint: #8799b3;", "--ui-text-faint: oklch(60% 0.02 250);");
    const badCss = path.join(tmp, "bad.css");
    fs.writeFileSync(badCss, broken, "utf8");

    const res = runVerify(["--obsidian-css", badCss]);
    assert.notEqual(res.status, 0, "Expected verify script to fail on non-hex color");
    assert.match(res.stderr, /Invalid 6-digit hex color/);
  });

  it("fails when contrast drops below WCAG 1.4.11 3:1 control border threshold", () => {
    const tmp = makeTempDir();
    const orig = fs.readFileSync(
      path.join(SKILL_DIR, "assets", "obsidian-daisyui-theme.css"),
      "utf8"
    );
    const broken = orig.replace("--ui-control-border: #56667c;", "--ui-control-border: #1e293b;");
    const badCss = path.join(tmp, "low-border.css");
    fs.writeFileSync(badCss, broken, "utf8");

    const res = runVerify(["--obsidian-css", badCss]);
    assert.notEqual(res.status, 0);
    assert.match(res.stderr, /WCAG 1\.4\.11/);
  });

  it("fails when a reference file is orphaned (not routed in SKILL.md)", () => {
    const tmp = makeTempDir();
    const copyDir = path.join(tmp, "riftspec-interfaces");
    fs.cpSync(SKILL_DIR, copyDir, { recursive: true });
    fs.writeFileSync(path.join(copyDir, "references", "core", "unrouted.md"), "# Orphan\n", "utf8");

    const res = runVerify(["--skill-root", copyDir]);
    assert.notEqual(res.status, 0);
    assert.match(res.stderr, /Orphan reference not routed in SKILL\.md: references\/core\/unrouted\.md/);
  });

  it("fails when a relative link inside references/ is broken", () => {
    const tmp = makeTempDir();
    const copyDir = path.join(tmp, "riftspec-interfaces");
    fs.cpSync(SKILL_DIR, copyDir, { recursive: true });
    const target = path.join(copyDir, "references", "mediums", "cli.md");
    fs.appendFileSync(target, "\nSee [missing](../core/does-not-exist.md).\n", "utf8");

    const res = runVerify(["--skill-root", copyDir]);
    assert.notEqual(res.status, 0);
    assert.match(res.stderr, /Broken relative link in references\/mediums\/cli\.md/);
  });

  it("verifies custom Web medium brand overrides via --theme-css (non-Obsidian dark + light)", () => {
    const tmp = makeTempDir();
    const orig = fs.readFileSync(
      path.join(SKILL_DIR, "assets", "obsidian-daisyui-theme.css"),
      "utf8"
    );
    const customCss = orig
      .replaceAll('data-theme="obsidian-dark"', 'data-theme="acme-dark"')
      .replaceAll('data-theme="obsidian-light"', 'data-theme="acme-light"');
    const customPath = path.join(tmp, "acme-theme.css");
    fs.writeFileSync(customPath, customCss, "utf8");

    const res = runVerify(["--theme-css", customPath]);
    assert.equal(res.status, 0, res.stderr + res.stdout);
    assert.match(res.stdout, /Web Axis 3 theme audit \(acme-dark \+ acme-light\)/);
    assert.match(res.stdout, /106 pairs across dark \+ light/);
  });

  it("fails custom --theme-css when @media (prefers-color-scheme: light) fallback drifts", () => {
    const tmp = makeTempDir();
    const orig = fs.readFileSync(
      path.join(SKILL_DIR, "assets", "obsidian-daisyui-theme.css"),
      "utf8"
    );
    const renamed = orig
      .replaceAll('data-theme="obsidian-dark"', 'data-theme="acme-dark"')
      .replaceAll('data-theme="obsidian-light"', 'data-theme="acme-light"');
    const drifted = renamed.replace(
      /(@media\s*\(prefers-color-scheme:\s*light\)[\s\S]*?--color-base-100:\s*)(#[0-9a-fA-F]{6});/,
      (_m, prefix, hex) => `${prefix}${hex.toLowerCase() === "#ffffff" ? "#f0f4f8" : "#ffffff"};`
    );
    assert.notEqual(drifted, renamed, "Expected light fallback --color-base-100 mutation to match");
    const badPath = path.join(tmp, "acme-drift.css");
    fs.writeFileSync(badPath, drifted, "utf8");

    const res = runVerify(["--theme-css", badPath]);
    assert.notEqual(res.status, 0);
    assert.match(res.stderr, /prefers-color-scheme: light.*token drift on --color-base-100/);
  });

  it("fails custom --theme-css when light theme block is missing", () => {
    const tmp = makeTempDir();
    const orig = fs.readFileSync(
      path.join(SKILL_DIR, "assets", "obsidian-daisyui-theme.css"),
      "utf8"
    );
    const darkOnly = orig
      .replaceAll('data-theme="obsidian-dark"', 'data-theme="acme-dark"')
      .replace(/\[data-theme="obsidian-light"\][\s\S]*$/, "");
    const badPath = path.join(tmp, "acme-dark-only.css");
    fs.writeFileSync(badPath, darkOnly, "utf8");

    const res = runVerify(["--theme-css", badPath]);
    assert.notEqual(res.status, 0);
    assert.match(res.stderr, /Expected at least one dark and one light/);
  });

  it("ignores Markdown link syntax inside inline/fenced code and fails when SKILL.md routes a missing file", () => {
    const tmp = makeTempDir();
    const copyDir = path.join(tmp, "riftspec-interfaces");
    fs.cpSync(SKILL_DIR, copyDir, { recursive: true });
    fs.appendFileSync(
      path.join(copyDir, "references", "core", "principles.md"),
      "\nExample: `[label](does-not-exist.md)`\n```md\n[fenced](also-missing.md)\n```\n",
      "utf8"
    );
    const okRes = runVerify(["--skill-root", copyDir]);
    assert.equal(okRes.status, 0, okRes.stderr + okRes.stdout);

    fs.appendFileSync(
      path.join(copyDir, "SKILL.md"),
      "\n| `references/core/ghost.md` | Ghost | Missing |\n",
      "utf8"
    );
    const failRes = runVerify(["--skill-root", copyDir]);
    assert.notEqual(failRes.status, 0);
    assert.match(failRes.stderr, /SKILL\.md routes missing path: references\/core\/ghost\.md/);
  });

  it("merges split [data-theme] blocks and rejects wrong selectors inside @media (prefers-color-scheme: light)", () => {
    const tmp = makeTempDir();
    const orig = fs.readFileSync(
      path.join(SKILL_DIR, "assets", "obsidian-daisyui-theme.css"),
      "utf8"
    );
    const splitTheme =
      orig
        .replaceAll('data-theme="obsidian-dark"', 'data-theme="brand-night"')
        .replaceAll('data-theme="obsidian-light"', 'data-theme="brand-day"') +
      '\n[data-theme="brand-night"] { font-feature-settings: "cv02"; }\n';
    const splitPath = path.join(tmp, "brand-split.css");
    fs.writeFileSync(splitPath, splitTheme, "utf8");

    const okRes = runVerify(["--theme-css", splitPath]);
    assert.equal(okRes.status, 0, okRes.stderr + okRes.stdout);

    const wrongSelector = splitTheme.replace(
      /(@media\s*\(prefers-color-scheme:\s*light\)\s*\{\s*):root:not\(\[data-theme\]\)/,
      "$1.unused-class"
    );
    const wrongPath = path.join(tmp, "brand-wrong-media.css");
    fs.writeFileSync(wrongPath, wrongSelector, "utf8");

    const failRes = runVerify(["--theme-css", wrongPath]);
    assert.notEqual(failRes.status, 0);
    assert.match(failRes.stderr, /Missing :root:not\(\[data-theme\]\) selector/);
  });

  it("rejects empty quoted description and ignores body YAML version snippets", () => {
    const tmp = makeTempDir();
    const copyDir = path.join(tmp, "riftspec-interfaces");
    fs.cpSync(SKILL_DIR, copyDir, { recursive: true });
    const skillMd = path.join(copyDir, "SKILL.md");

    // Body YAML snippet with version: "9.9.9" must not hijack --version
    fs.appendFileSync(skillMd, '\n```yaml\nmetadata:\n  version: "9.9.9"\n```\n', "utf8");
    const ver = runVerify(["--skill-root", copyDir, "--version"]);
    assert.equal(ver.status, 0);
    assert.doesNotMatch(ver.stdout, /9\.9\.9/);

    // Empty quoted description must fail frontmatter check
    const raw = fs.readFileSync(skillMd, "utf8");
    fs.writeFileSync(skillMd, raw.replace(/^description:.*$/m, 'description: ""'), "utf8");
    const emptyDesc = runVerify(["--skill-root", copyDir]);
    assert.equal(emptyDesc.status, 1);
    assert.match(emptyDesc.stderr, /Invalid YAML frontmatter/);
  });

  it("supports --mode light and --mode dark for single-mode custom Web Axis 3 themes (53 pairs)", () => {
    const tmp = makeTempDir();
    const lightBody = `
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
`;

    // 1. PASS: :root, [data-theme="quickbay-moss"] single-mode light
    const namedLightPath = path.join(tmp, "moss-named.css");
    fs.writeFileSync(namedLightPath, `:root,\n[data-theme="quickbay-moss"] {\n${lightBody}\n}\n`, "utf8");
    const resNamed = runVerify(["--theme-css", namedLightPath, "--mode", "light"]);
    assert.equal(resNamed.status, 0, resNamed.stderr + resNamed.stdout);
    assert.match(
      resNamed.stdout,
      /PASS: Web Axis 3 theme audit \(quickbay-moss, single-mode light\): 28 DaisyUI v5 tokens, :root no-JS fallback & WCAG 2\.1 AA \+ 1\.4\.11 \(53 pairs\)/
    );

    // 2. PASS: :root-only single-mode light (no [data-theme] attribute required)
    const rootOnlyPath = path.join(tmp, "moss-root.css");
    fs.writeFileSync(rootOnlyPath, `:root {\n${lightBody}\n}\n`, "utf8");
    const resRoot = runVerify(["--theme-css", rootOnlyPath, "--mode", "light"]);
    assert.equal(resRoot.status, 0, resRoot.stderr + resRoot.stdout);
    assert.match(
      resRoot.stdout,
      /PASS: Web Axis 3 theme audit \(:root, single-mode light\): 28 DaisyUI v5 tokens, :root no-JS fallback & WCAG 2\.1 AA \+ 1\.4\.11 \(53 pairs\)/
    );

    // 3. PASS: single-mode dark
    const origObsidian = fs.readFileSync(
      path.join(SKILL_DIR, "assets", "obsidian-daisyui-theme.css"),
      "utf8"
    );
    const darkOnlyCss = origObsidian
      .replaceAll('data-theme="obsidian-dark"', 'data-theme="midnight-dark"')
      .replace(/\[data-theme="obsidian-light"\][\s\S]*$/, "");
    const darkOnlyPath = path.join(tmp, "midnight-dark.css");
    fs.writeFileSync(darkOnlyPath, darkOnlyCss, "utf8");
    const resDark = runVerify(["--theme-css", darkOnlyPath, "--mode", "dark"]);
    assert.equal(resDark.status, 0, resDark.stderr + resDark.stdout);
    assert.match(
      resDark.stdout,
      /PASS: Web Axis 3 theme audit \(midnight-dark, single-mode dark\): 28 DaisyUI v5 tokens, :root no-JS fallback & WCAG 2\.1 AA \+ 1\.4\.11 \(53 pairs\)/
    );

    // 4. FAIL: low contrast in --mode light
    const lowContrastPath = path.join(tmp, "moss-low-contrast.css");
    fs.writeFileSync(
      lowContrastPath,
      `:root, [data-theme="quickbay-moss"] {\n${lightBody.replace("--ui-text-muted: #46545c;", "--ui-text-muted: #b0bcc2;")}\n}\n`,
      "utf8"
    );
    const resLow = runVerify(["--theme-css", lowContrastPath, "--mode", "light"]);
    assert.equal(resLow.status, 1);
    assert.match(resLow.stderr, /--ui-text-muted/);

    // 5. FAIL: missing :root no-JS fallback in --mode light
    const noRootPath = path.join(tmp, "moss-no-root.css");
    fs.writeFileSync(noRootPath, `[data-theme="quickbay-moss"] {\n${lightBody}\n}\n`, "utf8");
    const resNoRoot = runVerify(["--theme-css", noRootPath, "--mode", "light"]);
    assert.equal(resNoRoot.status, 1);
    assert.match(resNoRoot.stderr, /:root/);

    // 6. FAIL: dark theme passed with --mode light
    const resWrongMode = runVerify(["--theme-css", darkOnlyPath, "--mode", "light"]);
    assert.equal(resWrongMode.status, 1);
    assert.match(resWrongMode.stderr, /Expected at least one light/i);

    // 7. FAIL (exit 2): invalid --mode value or missing value
    const resBadMode = runVerify(["--mode", "sepia"]);
    assert.equal(resBadMode.status, 2);
    assert.match(resBadMode.stderr, /--mode/);
    const resMissingMode = runVerify(["--mode"]);
    assert.equal(resMissingMode.status, 2);
    assert.match(resMissingMode.stderr, /--mode/);
  });
});
