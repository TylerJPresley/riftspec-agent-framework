# Webhook Relay

Blueprint status: Draft
Status: Review

## Layer 1 — Vision

### 1. Need
1. Internal tools need reliable delivery of outbound webhooks to partner endpoints when transient network errors occur.

### 2. Actors and outsiders
1. Internal service (actor): submits webhook events for delivery.
2. Partner endpoint (outsider): external HTTPS receiver requiring HMAC-SHA256 signed requests.

### 3. Value
1. Given an internal service submits a webhook event, when a partner endpoint fails transiently, then the relay retries delivery without dropping the event.

### 4. Focus
1. In scope: HTTP ingestion, HMAC-SHA256 signing, retry delivery, health endpoint.
2. Out of scope: Partner onboarding UI, billing.

### 5. Success measures
1. Not supplied: target delivery success rate and partner SLA window.

### 6. Qualities and constraints
1. Signing uses HMAC-SHA256.
2. Not supplied: production signing-secret rotation schedule.

### 7. Vocabulary
1. None.

### 8. Costs
1. None.

### 9. Risks
1. None.

### 10. Open Concerns
1. None.

### 11. Assumptions
1. None.

### 12. Decisions
1. None.
