# Archetype Adapter — Cloud Operations, IaC & CI/CD

Load alongside `references/core/*` when authoring infrastructure as code (Terraform, AWS CDK, CloudFormation, Docker/Compose, Kubernetes) or CI/CD pipelines.

---

## 1. Infrastructure as Code & Least-Privilege Security

- **Source → Deploy only:** Define all environments, networking, IAM, queues, and databases in versioned IaC. Never hand-edit live production consoles or hosts—drift breaks reproducibility and rollback safety.
- **Least-privilege IAM & network isolation:** Scope IAM roles, database users, and API tokens to exact resources and actions (no wildcard `*` on sensitive actions/resources). Keep databases and internal services in private subnets with explicit egress controls and TLS 1.2+/1.3 in transit + encryption at rest.
- **Runtime secret injection:** Inject secrets strictly from a managed vault/secret manager or protected CI environment at runtime—never bake secrets into container layers, IaC state defaults, AMIs, or git history.
- **Pinned, reproducible builds:** Pin base container image digests/tags, CI action commits, and tool versions; run containers as non-root with read-only root filesystems and explicit CPU/memory requests and limits.

---

## 2. Immutable Rollouts, CI Gates & Recovery Drills

- **Build once, promote everywhere:** Produce one immutable, signed/hashed artifact in CI and promote the exact artifact across dev → staging → prod using environment-only configuration—never rebuild differently per stage.
- **Fast, deterministic CI gates:** Run lint, typecheck, unit/integration tests, and security/IaC plan diffs (`terraform plan` / `cdk diff` / `audit.mjs`) automatically before merge; block merges on unexplained destructive resource replacements (`destroy` + `recreate` of stateful databases or buckets).
- **Small, reversible rollouts:** Roll out via blue/green, canary, or rolling health-gated batches with automatic rollback triggers on error-rate/latency spikes.
- **Pre-mortems & tested backups:** Verify automated backups, point-in-time recovery, and rollback procedures in staging before production cutover—an untested backup or rollback path is assumed broken.
