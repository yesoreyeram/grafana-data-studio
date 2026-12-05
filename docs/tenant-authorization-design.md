# Joint tenant and authorization design (#8/#9)

Status: proposed for joint security review; does not approve persistence or protected routes.

## Identity and scope
Verify issuer, audience, signature, expiry and actor identity at the platform boundary. Resolve tenant membership server-side; caller tenant headers are never authority. Bridge service authentication alone cannot authorize a human operation. Scheduled callers require separate scoped service identity; unsupported mappings deny. Protocol selection and Grafana propagation remain subject to ADR-0006 and #14.

## Registry
Use PostgreSQL only. Every tenant-owned relation has a non-null tenant key; primary/unique and foreign keys include tenant scope, including dependency edges and immutable revisions. Repository methods require trusted scope and use parameterized tenant predicates. No unscoped fallback. Consider row-level security as defence in depth with non-owner application role and transaction-local scope; verify pool reuse and migration roles before adoption. Do not rely on RLS alone.

## Authorization
Default deny. Distinguish discover, preview, execute, manage, publish, credential write, rotate and revoke. Check connection, resource, capability revision and all transitive dependencies before secret resolution. Missing or unauthorized objects return indistinguishable sanitized responses. Validate current policy and destination budgets, recheck revocation before secret resolution and execution. No cached allow decisions initially.

## Lifecycle
Optimistic concurrency for mutable drafts; atomic publication of immutable versions. Scope pagination and cache keys by tenant and relevant authorization context. Store only opaque credential references; no plaintext registry values. Separate secret lifecycle permissions; local revocation is not upstream invalidation. External provider/key management and recovery require ADR-0005 review.

## Required negative tests
Two tenants with identical object IDs; guessed foreign IDs; cross-tenant dependency; missing scope; forged/expired identity; role escalation; revoked grant; pool scope leakage; concurrent update; unauthorized secret resolution. Test that deny paths never invoke secret provider or network adapter. Define in-flight revocation semantics before implementation.

## Gate
Joint review must record agreement on tenant derivation, scoped keys, predicates and fail-closed behaviour before #8 persistence. #9 implementation follows #8; protected routes remain disabled until both acceptance criteria pass. This document is a proposal, not evidence of passing any gate.
