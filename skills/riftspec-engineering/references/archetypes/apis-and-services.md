# Archetype Adapter — APIs & Services

Load alongside `references/core/*` when building HTTP/REST, RPC/gRPC, GraphQL, or webhook backend services.

---

## 1. Contract, Semantics & Validation

- **Resource & method discipline:** Use accurate status semantics (`200`/`201`/`202`/`204` success, `400`/`422` validation, `401` unauthenticated, `403` forbidden, `404` not found, `409` conflict, `429` rate limited, `503` overloaded). Never return `200 OK` wrapping an error body.
- **Strict boundary schemas:** Validate headers, path params, query params, and request bodies with strict unknown-field policies and explicit max body sizes. Enforce `Content-Type` checking.
- **Stable error envelope:** Return a consistent machine-readable error shape (e.g., RFC 9457 Problem Details: `type`, `title`, `status`, `detail`, `request_id`, field-level `errors[]`) without leaking stack traces or internal SQL.
- **Pagination & filtering:** Prefer opaque **cursor pagination** over deep `OFFSET` queries on live tables (stable under inserts/deletes, constant DB cost). Always enforce a server-side `max_limit` cap and explicit default sort order.

---

## 2. Idempotency, Rate Limits, Webhooks & Evolution

- **Idempotent mutations:** Require/accept `Idempotency-Key` on non-idempotent `POST` mutations (billing, orders, invites, resource creation); persist key + payload hash atomically and reject hash mismatches (`409`/`422`).
- **Rate limiting & abuse defense:** Apply per-actor / per-IP / per-key rate limits (especially on auth, password reset, OTP, search, and expensive compute endpoints) returning `429` + `Retry-After` and standard rate-limit headers.
- **Webhooks (inbound & outbound):**
  - *Inbound:* Verify HMAC signatures over the **raw** request body using constant-time comparison, check timestamp tolerance to prevent replay attacks, acknowledge fast (`2xx`), and process asynchronously with deduplication.
  - *Outbound:* Sign payloads with versioned HMAC secrets, enforce strict SSRF allowlists (block RFC1918/loopback/metadata IPs), bound timeouts, and retry with exponential backoff + DLQ visibility.
- **Backward-compatible evolution:** Prefer additive changes (optional fields, new endpoints). Version (`v1` → `v2`) only on unavoidable breaking changes, and publish explicit deprecation headers (`Deprecation`, `Sunset`) with migration windows.
