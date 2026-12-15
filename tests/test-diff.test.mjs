import { test, after } from "node:test";
import assert from "node:assert";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// Every temp directory a test makes is removed when the file finishes (tmp-hygiene.test.mjs guards this).
const madeDirs = [];
function mk(prefix) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  madeDirs.push(d);
  return d;
}
after(() => {
  const root = path.resolve(os.tmpdir()) + path.sep;
  for (const d of madeDirs) if (path.resolve(d).startsWith(root)) fs.rmSync(d, { recursive: true, force: true });
});

const here = path.dirname(new URL(import.meta.url).pathname);
const SCRIPT = path.join(path.dirname(new URL(import.meta.url).pathname), "..", "skills", "riftspec-lifecycle", "scripts", "test-diff.mjs");

function run(args, cwd) {
  try {
    const out = execFileSync("node", [SCRIPT, ...args], { encoding: "utf8", cwd });
    return { code: 0, out };
  } catch (e) {
    return { code: e.status ?? 1, out: (e.stdout || "") + (e.stderr || "") };
  }
}

function git(dir, ...args) {
  execFileSync("git", args, { cwd: dir, stdio: "pipe" });
}

function repo() {
  const d = mk("tdiff-");
  git(d, "init", "-q");
  git(d, "config", "user.email", "t@t.t");
  git(d, "config", "user.name", "t");
  git(d, "config", "commit.gpgsign", "false");
  return d;
}

function write(dir, rel, body) {
  const p = path.join(dir, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, body);
}

function commit(dir, msg) {
  git(dir, "add", "-A");
  git(dir, "commit", "-q", "-m", msg);
}

test("lists modified test", () => {
  const d = repo();
  write(d, "tests/a.test.js", "1\n");
  commit(d, "init");
  write(d, "tests/a.test.js", "1\n2\n");
  const r = run(["--base", "HEAD"], d);
  assert.strictEqual(r.code, 0);
  assert.match(r.out, /^M tests\/a\.test\.js \+1 -0$/m);
  assert.match(r.out, /test-diff: touched=1 new=0/);
});

test("lists deleted test", () => {
  const d = repo();
  write(d, "tests/a.test.js", "1\n2\n");
  commit(d, "init");
  fs.rmSync(path.join(d, "tests/a.test.js"));
  const r = run(["--base", "HEAD"], d);
  assert.match(r.out, /^D tests\/a\.test\.js \+0 -2$/m);
  assert.match(r.out, /touched=1 new=0/);
});

test("lists renamed test", () => {
  const d = repo();
  write(d, "tests/a.test.js", "x\ny\nz\n");
  commit(d, "init");
  git(d, "mv", "tests/a.test.js", "tests/b.test.js");
  const r = run(["--base", "HEAD"], d);
  assert.match(r.out, /^R tests\/a\.test\.js -> tests\/b\.test\.js \+0 -0$/m);
  assert.match(r.out, /touched=1 new=0/);
});

test("counts new test without listing", () => {
  const d = repo();
  write(d, "tests/a.test.js", "1\n");
  commit(d, "init");
  write(d, "tests/added.test.js", "new\n");
  const r = run(["--base", "HEAD"], d);
  assert.doesNotMatch(r.out, /added\.test\.js/);
  assert.match(r.out, /touched=0 new=1/);
});

test("ignores non-test files", () => {
  const d = repo();
  write(d, "src/a.js", "1\n");
  commit(d, "init");
  write(d, "src/a.js", "1\n2\n");
  const r = run(["--base", "HEAD"], d);
  assert.doesNotMatch(r.out, /^M /m);
  assert.match(r.out, /touched=0 new=0/);
});

test("plan names all touched tests", () => {
  const d = repo();
  write(d, "tests/a.test.js", "1\n");
  commit(d, "init");
  write(d, "tests/a.test.js", "1\n2\n");
  const plan = path.join(d, "plan.md");
  fs.writeFileSync(plan, "## Existing tests changed\n- tests/a.test.js :: covers the new branch\n");
  const r = run(["--base", "HEAD", "--plan", plan], d);
  assert.strictEqual(r.code, 0, r.out);
  assert.doesNotMatch(r.out, /UNNAMED|NOREASON/);
});

test("UNNAMED when plan omits a touched test", () => {
  const d = repo();
  write(d, "tests/a.test.js", "1\n");
  commit(d, "init");
  write(d, "tests/a.test.js", "1\n2\n");
  const plan = path.join(d, "plan.md");
  fs.writeFileSync(plan, "## Existing tests changed\n");
  const r = run(["--base", "HEAD", "--plan", plan], d);
  assert.strictEqual(r.code, 1);
  assert.match(r.out, /UNNAMED tests\/a\.test\.js/);
});

test("NOREASON when plan line has no reason", () => {
  const d = repo();
  write(d, "tests/a.test.js", "1\n");
  commit(d, "init");
  write(d, "tests/a.test.js", "1\n2\n");
  const plan = path.join(d, "plan.md");
  fs.writeFileSync(plan, "## Existing tests changed\n- tests/a.test.js ::\n");
  const r = run(["--base", "HEAD", "--plan", plan], d);
  assert.strictEqual(r.code, 1);
  assert.match(r.out, /NOREASON tests\/a\.test\.js/);
});

test("UNTOUCHED warning", () => {
  const d = repo();
  write(d, "tests/a.test.js", "1\n");
  commit(d, "init");
  write(d, "tests/a.test.js", "1\n2\n");
  const plan = path.join(d, "plan.md");
  fs.writeFileSync(plan, "## Existing tests changed\n- tests/a.test.js :: reason\n- tests/ghost.test.js :: never changed\n");
  const r = run(["--base", "HEAD", "--plan", plan], d);
  assert.strictEqual(r.code, 0, r.out);
  assert.match(r.out, /UNTOUCHED tests\/ghost\.test\.js/);
});

test("exit 2 outside a git repo", () => {
  const d = mk("tdiff-nogit-");
  const r = run(["--base", "HEAD"], d);
  assert.strictEqual(r.code, 2);
});

test("no changes", () => {
  const d = repo();
  write(d, "tests/a.test.js", "1\n");
  commit(d, "init");
  const r = run(["--base", "HEAD"], d);
  assert.strictEqual(r.code, 0);
  assert.match(r.out, /touched=0 new=0/);
});

test("path with spaces", () => {
  const d = repo();
  write(d, "tests/a b.test.js", "1\n");
  commit(d, "init");
  write(d, "tests/a b.test.js", "1\n2\n");
  const r = run(["--base", "HEAD"], d);
  assert.match(r.out, /^M tests\/a b\.test\.js \+1 -0$/m);
  assert.match(r.out, /touched=1 new=0/);
});

test("auto-detects branch base on feature branch without --base (committed + uncommitted)", () => {
  const d = repo();
  git(d, "checkout", "-q", "-b", "main");
  write(d, "tests/a.test.js", "assert.equal(1, 1);\n");
  write(d, "tests/b.test.js", "assert.equal(2, 2);\n");
  commit(d, "init on main");

  git(d, "checkout", "-q", "-b", "feature/demo");
  write(d, "tests/a.test.js", "assert.equal(1, 1);\nassert.equal(3, 3);\n");
  commit(d, "committed test change on feature");
  write(d, "tests/b.test.js", "assert.equal(2, 2);\nassert.equal(4, 4);\n");

  const bare = run([], d);
  assert.strictEqual(bare.code, 0, bare.out);
  assert.match(bare.out, /^M tests\/a\.test\.js \+1 -0$/m);
  assert.match(bare.out, /^M tests\/b\.test\.js \+1 -0$/m);
  assert.match(bare.out, /test-diff: touched=2 new=0/);

  const plan = path.join(d, "plan.md");
  fs.writeFileSync(plan, "## Existing tests changed\n- tests/a.test.js :: covers committed branch work\n");
  const withPlan = run(["--plan", plan], d);
  assert.strictEqual(withPlan.code, 1, withPlan.out);
  assert.match(withPlan.out, /UNNAMED tests\/b\.test\.js/);
  assert.doesNotMatch(withPlan.out, /UNNAMED tests\/a\.test\.js/);
});

test("numbered ## 6. Existing tests changed heading parses cleanly", () => {
  const d = repo();
  write(d, "tests/a.test.js", "1\n");
  commit(d, "init");
  write(d, "tests/a.test.js", "1\n2\n");
  const plan = path.join(d, "plan.md");
  fs.writeFileSync(plan, "## 6. Existing tests changed\n- tests/a.test.js :: updated for new behavior\n");
  const r = run(["--base", "HEAD", "--plan", plan], d);
  assert.strictEqual(r.code, 0, r.out);
  assert.doesNotMatch(r.out, /UNNAMED|NOREASON/);
});

test("flags WEAKENED when test adds test.skip or deletes assertions", () => {
  const d = repo();
  write(d, "tests/a.test.js", 'test("ok", () => {\n  assert.equal(1, 1);\n  assert.equal(2, 2);\n});\n');
  commit(d, "init");

  // Case 1: adding test.skip without --plan -> exit 1 WEAKENED
  write(d, "tests/a.test.js", 'test.skip("ok", () => {\n  assert.equal(1, 1);\n  assert.equal(2, 2);\n});\n');
  const skipRun = run(["--base", "HEAD"], d);
  assert.strictEqual(skipRun.code, 1, skipRun.out);
  assert.match(skipRun.out, /^WEAKENED tests\/a\.test\.js:/m);

  // Case 2: net-deleted assert.equal without --plan -> exit 1 WEAKENED
  write(d, "tests/a.test.js", 'test("ok", () => {\n  assert.equal(1, 1);\n});\n');
  const delRun = run(["--base", "HEAD"], d);
  assert.strictEqual(delRun.code, 1, delRun.out);
  assert.match(delRun.out, /^WEAKENED tests\/a\.test\.js:/m);

  // Case 3: justified in --plan with reason -> exit 0 with WARN weakened
  const plan = path.join(d, "plan.md");
  fs.writeFileSync(plan, "## 5. Existing tests changed\n- tests/a.test.js :: removed redundant assertion after refactor\n");
  const justifiedRun = run(["--base", "HEAD", "--plan", plan], d);
  assert.strictEqual(justifiedRun.code, 0, justifiedRun.out);
  assert.match(justifiedRun.out, /^WARN weakened tests\/a\.test\.js:/m);

  // Case 4: unnamed in --plan -> exit 1 with WEAKENED and UNNAMED
  fs.writeFileSync(plan, "## 5. Existing tests changed\n");
  const unnamedRun = run(["--base", "HEAD", "--plan", plan], d);
  assert.strictEqual(unnamedRun.code, 1, unnamedRun.out);
  assert.match(unnamedRun.out, /^WEAKENED tests\/a\.test\.js:/m);
  assert.match(unnamedRun.out, /^UNNAMED tests\/a\.test\.js$/m);
});

test("rejects unknown flags like --from with exit 2", () => {
  const d = repo();
  write(d, "tests/a.test.js", "1\n");
  commit(d, "init");
  const r = run(["--from", "HEAD"], d);
  assert.strictEqual(r.code, 2, r.out);
  assert.match(r.out, /usage:/i);
});

test("detects Rust, Java, Kotlin, Ruby, and C# test files", () => {
  const d = repo();
  const files = [
    "src/parser_test.rs",
    "src/ParserTest.java",
    "src/ParserTest.kt",
    "spec/parser_spec.rb",
    "src/ParserTests.cs",
  ];
  for (const f of files) write(d, f, "line1\n");
  commit(d, "init");
  for (const f of files) write(d, f, "line1\nline2\n");
  const r = run(["--base", "HEAD"], d);
  assert.strictEqual(r.code, 0, r.out);
  for (const f of files) assert.match(r.out, new RegExp(`^M ${f.replace(/\./g, "\\.")} \\+1 -0$`, "m"));
  assert.match(r.out, /test-diff: touched=5 new=0/);
});

test("flags WEAKENED on renamed test that adds test.skip or deletes assertions", () => {
  const d = repo();
  const orig = [
    'import { test } from "node:test";',
    'import assert from "node:assert";',
    'test("alpha", () => {',
    "  const x = 1;",
    "  const y = 2;",
    "  assert.equal(x, 1);",
    "  assert.equal(y, 2);",
    "  assert.equal(x + y, 3);",
    "});",
  ].join("\n") + "\n";
  write(d, "tests/orig.test.js", orig);
  commit(d, "init");

  git(d, "mv", "tests/orig.test.js", "tests/renamed.test.js");
  const weakened = [
    'import { test } from "node:test";',
    'import assert from "node:assert";',
    'test.skip("alpha", () => {',
    "  const x = 1;",
    "  const y = 2;",
    "  assert.equal(x, 1);",
    "  assert.equal(x + y, 3);",
    "});",
  ].join("\n") + "\n";
  write(d, "tests/renamed.test.js", weakened);

  const r = run(["--base", "HEAD"], d);
  assert.strictEqual(r.code, 1, r.out);
  assert.match(r.out, /^R tests\/orig\.test\.js -> tests\/renamed\.test\.js /m);
  assert.match(r.out, /^WEAKENED tests\/renamed\.test\.js:.*added skip marker \(test\.skip\).*net deleted assertions/m);
});

test("plan parses backticked paths in Existing tests changed", () => {
  const d = repo();
  write(d, "tests/a.test.js", "1\n");
  commit(d, "init");
  write(d, "tests/a.test.js", "1\n2\n");
  const plan = path.join(d, "plan.md");
  fs.writeFileSync(plan, "## Existing tests changed\n- `tests/a.test.js` :: covers backticked path\n");
  const r = run(["--base", "HEAD", "--plan", plan], d);
  assert.strictEqual(r.code, 0, r.out);
  assert.doesNotMatch(r.out, /UNNAMED|NOREASON/);
});

test("ignores skip markers in comments and quoted strings while catching real skip markers across languages", () => {
  const d = repo();
  write(d, "tests/meta.test.js", 'test("base", () => {\n  assert.equal(1, 1);\n});\n');
  write(d, "tests/a.test.js", 'test("a", () => {\n  assert.equal(1, 1);\n});\n');
  write(d, "tests/test_py.py", "def test_ok():\n    assert 1 == 1\n");
  write(d, "src/lib_test.rs", "#[test]\nfn ok() { assert_eq!(1, 1); }\n");
  commit(d, "init");

  // Comments and quoted literals containing skip markers must NOT false-trigger WEAKENED
  write(
    d,
    "tests/meta.test.js",
    [
      'test("base", () => {',
      "  assert.equal(1, 1);",
      "});",
      '// test.skip("commented"); it.skip("commented");',
      '/* describe.skip("commented") */',
      ' * xit("commented")',
      "# @pytest.mark.skip",
      'test("handles test.skip and it.skip literals", () => {',
      '  const samples = [\'test.skip("a", () => {})\', \'it.skip("b", () => {})\', \'{ skip: true }\', "@pytest.mark.skip", "#[ignore]"];',
      "  assert.equal(samples.length, 5);",
      "});",
    ].join("\n") + "\n"
  );
  const safeRun = run(["--base", "HEAD"], d);
  assert.strictEqual(safeRun.code, 0, safeRun.out);
  assert.doesNotMatch(safeRun.out, /WEAKENED/);

  // Real skip markers across JS/TS, Python, and Rust must still be caught
  const jsCases = [
    ['test.skip("a", () => {\n  assert.equal(1, 1);\n});\n', /added skip marker \(test\.skip\)/],
    ['it.skip("a", () => {\n  assert.equal(1, 1);\n});\n', /added skip marker \(it\.skip\)/],
    ['xit("a", () => {\n  assert.equal(1, 1);\n});\n', /added skip marker \(xit\(\)/],
    ['test("a", { skip: true }, () => {\n  assert.equal(1, 1);\n});\n', /added skip marker \(\{ skip: true \}\)/],
  ];
  for (const [body, expected] of jsCases) {
    write(d, "tests/a.test.js", body);
    const r = run(["--base", "HEAD"], d);
    assert.strictEqual(r.code, 1, `expected WEAKENED for ${body}\n${r.out}`);
    assert.match(r.out, expected);
  }
  // Restore JS file, verify Python @pytest.mark.skip
  write(d, "tests/a.test.js", 'test("a", () => {\n  assert.equal(1, 1);\n});\n');
  write(d, "tests/test_py.py", "@pytest.mark.skip\ndef test_ok():\n    assert 1 == 1\n");
  const pyRun = run(["--base", "HEAD"], d);
  assert.strictEqual(pyRun.code, 1, pyRun.out);
  assert.match(pyRun.out, /added skip marker \(@pytest\.mark\.skip\)/);

  // Restore Python file, verify Rust #[ignore]
  write(d, "tests/test_py.py", "def test_ok():\n    assert 1 == 1\n");
  write(d, "src/lib_test.rs", "#[test]\n#[ignore]\nfn ok() { assert_eq!(1, 1); }\n");
  const rsRun = run(["--base", "HEAD"], d);
  assert.strictEqual(rsRun.code, 1, rsRun.out);
  assert.match(rsRun.out, /added skip marker \(#\[ignore\]\)/);
});

test("flags WEAKENED on deleted assertions in Python, Java/Kotlin, C#, and Ruby", () => {
  const cases = [
    {
      name: "Python self.assertEqual",
      file: "tests/test_calc.py",
      before: "class T:\n    def test_a(self):\n        self.assertEqual(1, 1)\n        self.assertEqual(2, 2)\n",
      after: "class T:\n    def test_a(self):\n        self.assertEqual(1, 1)\n",
    },
    {
      name: "Python bare assert statement",
      file: "tests/test_bare.py",
      before: "def test_a():\n    x = 1\n    assert x == 1\n    assert x > 0\n",
      after: "def test_a():\n    x = 1\n    assert x > 0\n",
    },
    {
      name: "Java assertEquals",
      file: "src/CalcTest.java",
      before: "class CalcTest {\n  void t() {\n    assertEquals(1, 1);\n    assertTrue(true);\n  }\n}\n",
      after: "class CalcTest {\n  void t() {\n    assertTrue(true);\n  }\n}\n",
    },
    {
      name: "C# Assert.Equal",
      file: "src/CalcTests.cs",
      before: "class CalcTests {\n  void T() {\n    Assert.Equal(1, 1);\n    Assert.NotNull(this);\n  }\n}\n",
      after: "class CalcTests {\n  void T() {\n    Assert.NotNull(this);\n  }\n}\n",
    },
    {
      name: "Ruby assert_equal and .should",
      file: "spec/calc_spec.rb",
      before: "def test_a\n  assert_equal(1, 1)\n  x.should eq(2)\nend\n",
      after: "def test_a\n  assert_equal(1, 1)\nend\n",
    },
  ];

  for (const tc of cases) {
    const d = repo();
    write(d, tc.file, tc.before);
    commit(d, "init");
    write(d, tc.file, tc.after);
    const r = run(["--base", "HEAD"], d);
    assert.strictEqual(r.code, 1, `expected WEAKENED for ${tc.name}\n${r.out}`);
    assert.match(r.out, new RegExp(`^WEAKENED ${tc.file.replace(/\./g, "\\.")}:.*net deleted assertions`, "m"), tc.name);
  }
});
