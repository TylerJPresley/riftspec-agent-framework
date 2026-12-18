# Archetype Adapter — AI & Agent Backends

Load alongside `references/core/*` when integrating LLM APIs, RAG pipelines, structured extraction, or tool-calling agents into backend services.

---

## 1. Trust Boundaries & Prompt-Injection Defense

- **Untrusted content is strictly data:** Treat user uploads, web pages, emails, DB records, logs, and tool outputs retrieved into context as untrusted data—never concatenate them into system instructions without explicit structural isolation and strict output/tool policy enforcement in deterministic code.
- **Deterministic authorization on every tool call:** Never rely on a system prompt alone to prevent unauthorized reads, writes, or cross-tenant access. Enforce actor authZ, tenant scoping, SSRF checks, argument schemas, and human-in-the-loop approval gates **in application code** outside the model.
- **Data privacy & retention:** Redact secrets and unnecessary PII before sending prompts to external model providers, honor zero-data-retention/opt-out settings where required, and avoid logging raw sensitive prompts in plaintext.

---

## 2. Structured Outputs, Budgets & Reliability

- **Parse and validate every model output:** Validate JSON/structured responses against a strict schema at the boundary (retrying with compact validation feedback at most once or twice, then failing cleanly)—never pass raw model output directly to SQL, shell commands, or `eval`.
- **Hard budgets on tokens, turns, latency & cost:** Enforce explicit max input/output tokens, max agent loop steps/tool calls, per-request deadlines, and per-tenant spend/rate limits so runaway loops or adversarial inputs cannot exhaust budgets.
- **Graceful fallback & provider isolation:** Wrap model providers behind a thin local adapter with timeouts, `429`/transient retry with jitter, and clear degraded-mode behavior when upstream models throttle or go down.

---

## 3. Evals, Versioning & Regression Discipline

- **Pin models and prompts like code:** Version prompt templates, system instructions, tool schemas, and exact model snapshot IDs in git—never silently float on moving aliases in production without testing.
- **Frozen eval corpus before tuning:** Maintain a small, realistic golden eval set (covering happy paths, edge cases, refusals, and injection attempts) and run measure-change-verify comparisons (see [../core/performance-and-resilience.md](../core/performance-and-resilience.md)) before shipping prompt or model swaps.
- **Observability:** Log model ID, prompt version, token counts, latency, tool-call counts, schema-failure rates, and cost per request with correlation IDs.
