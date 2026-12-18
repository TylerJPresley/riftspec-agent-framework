# Medium Adapter — CLI & TUI (Terminal)

Load alongside `references/core/*` when building command-line interfaces, developer tools, verification gates, or interactive terminal UIs (TUIs). Grounded in `clig.dev` and POSIX conventions.

---

## 1. Command Grammar, Flags & Interactivity

- **Predictable grammar:** Use lowercase `kebab-case` for commands and flags (`mytool <noun> <verb>` or `<tool> <verb> <target>`). Keep positional arguments sparse (`0–2`; switch to named flags once order stops being obvious).
- **Standard flags (never reinvent conventions):**
  - `-h`, `--help` — Print concise usage, key flags, concrete examples, and exit codes to `stdout`, then exit `0`.
  - `-V`, `--version` — Print exact tool version to `stdout`, then exit `0`.
  - `-v`, `--verbose` / `-q`, `--quiet` — Explicit verbosity control.
  - `-y`, `--yes` / `--force` — Non-interactive bypass for confirmations in scripts and CI.
  - `--dry-run` — Preview every planned mutation without writing files or calling mutating APIs.
  - `--json` — Emit clean, stable, parseable JSON to `stdout` (zero banners, spinners, or ANSI codes).
- **Never hang in scripts (non-TTY discipline):**
  - Check `process.stdin.isTTY` / `process.stdout.isTTY` before launching interactive prompts, checklists, or pagers.
  - If an interactive confirmation or input is required and `stdin` is not a TTY (and no `--yes`/flag was supplied), **fail fast with exit `2`** and print the exact non-interactive flag to pass.
- **Composability, `--` & config paths:** Accept `-` or piped `stdin` where natural, honor `--` as end-of-options (so filenames starting with `-` parse safely), follow **XDG Base Directories** (`XDG_CONFIG_HOME`, `XDG_CACHE_HOME`, `XDG_STATE_HOME`) for user config/cache/state files, and resolve precedence strictly in order: **CLI flags > environment variables > project config > user config > built-in defaults**.

---

## 2. Output Streams, Formatting & TUI Craft

- **Strict stream separation:**
  - **`stdout`:** Primary requested output only (data, tables, `--json`, diffs, `--help`, `--version`). Never pollute `stdout` with debug logs, progress spinners, or update banners so `tool list | jq` never breaks.
  - **`stderr`:** Diagnostics, warnings, progress indicators, interactive prompts, and actionable errors.
- **Color & width hygiene:**
  - Use the standard ANSI 16-color palette (respects the user's terminal theme) and pair colors with explicit labels (`PASS`, `FAIL`, `WARN`, `+`/`-`) — never color alone.
  - Disable ANSI color codes automatically when `NO_COLOR` is set (takes precedence over `FORCE_COLOR`/`CLICOLOR_FORCE`), `TERM=dumb`, `--json` is active, or `stdout`/`stderr` is not a TTY.
  - Respect terminal width (`COLUMNS`, defaulting safely to `80` when piped), align tabular columns cleanly, and avoid spamming unbounded scrollback walls of text.
- **Interactive TUI discipline (checklists, dashboards, pickers):**
  - Keep navigation consistent (`↑`/`↓` or `j`/`k` move, `Space` toggle, `Enter` confirm, `Esc`/`q` cancel/quit, `?` help).
  - Always show a compact footer hint line with active keys so users never guess how to exit.
  - Restore terminal state cleanly (raw mode off, cursor visible, alternate screen exited) on **every** exit path—including uncaught errors and `SIGINT`.

---

## 3. Exit Codes, Signals, Security & CLI Verification

- **Stable POSIX exit-code contract:**
  - `0` — Success.
  - `1` — Operational, check, or runtime failure.
  - `2` — Invalid CLI usage, unknown flag, or missing required argument.
  - `130` — Terminated by `SIGINT` (`Ctrl+C`).
  - Avoid shell-reserved ranges (`126`, `127`, `128+n` outside standard signal codes) and document any domain-specific codes in `--help`.
- **Graceful signal cleanup:** Trap `SIGINT` and `SIGTERM`, cancel active work, remove temporary files and child processes cleanly, and exit promptly (`130` / `143`).
- **Actionable errors:** Follow [../core/content-and-language.md](../core/content-and-language.md): state what failed, show received vs. expected values, and print the exact valid command or `--help` pointer to `stderr`.
- **CLI security & secret hygiene:**
  - Never print secrets, tokens, or private keys to `stdout`, `stderr`, or crash traces.
  - Never require secrets as bare CLI flags (`--token secret` leaks into `ps` and shell history); read them from environment variables, files, or piped `stdin` (`--token-stdin`).
  - Invoke subprocesses with argument arrays (`execFileSync`/`spawnSync` without shell interpolation) to prevent command injection.
- **CLI Evidence Pack (see [../core/verification-and-review.md](../core/verification-and-review.md)):** Verify and capture verbatim transcripts for (1) `--help`, (2) interactive TTY run, (3) piped non-TTY run confirming zero ANSI escapes and no prompt hang, (4) `--json` parsed strictly by `JSON.parse`/`jq`, (5) bad-arg error returning exit `2` on `stderr`, and (6) `NO_COLOR=1` + clean `SIGINT` exit.
