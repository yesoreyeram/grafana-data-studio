# ADR-0008: Read-only initial capabilities

**Status:** Accepted direction

## Context

The first release needs useful discovery and bounded query workflows without the amplified impact of arbitrary mutations.

## Decision

Initial published capabilities are read-only only when both the reviewed operation/query allowlist and upstream privilege constraints permit them. HTTP method `GET` is not proof of read-only behavior: allow only reviewed operations with documented semantics, constrain redirects and destinations, and require explicit review for any provider operation that could mutate state. Apply egress policy at actual dial to every network adapter, including PostgreSQL, as well as least-privilege provider identities and contract validation. Arbitrary code, unrestricted proxying, and mutation operations are out of scope.

For PostgreSQL, require a dedicated least-privilege role and read-only transaction where supported, but do not treat transaction mode as sufficient: functions can have side effects or reach external systems. Permit only reviewed query forms and a conservative function allowlist; deny unknown, volatile, security-definer, or externally effectful functions unless specifically reviewed and tested. Enforce one statement, timeouts, row/byte limits, and cancellation. The residual risk of incorrectly classified upstream functions is not eliminated; do not claim absolute side-effect freedom.

## Alternatives

* **Allow writes behind a UI warning:** rejected because warnings do not enforce policy.
* **Treat HTTP GET or a read-only transaction as proof of safety:** rejected because application endpoints and database functions may still cause side effects.
* **Rely on query parsing alone:** rejected because parsing is not a sufficient side-effect control.

## Consequences and gates

PostgreSQL must use a read-only identity and transaction where supported, bounded statement/transaction timeout, egress enforcement, reviewed query/function allowlists, and tests for writes, DDL, data-modifying CTEs, multiple statements, disallowed functions, and unchanged fixtures. HTTP capabilities require a reviewed operation allowlist and destination policy; method alone is insufficient. Assign residual-risk acceptance to the security reviewer before enabling providers. Any future write capability requires a new ADR, explicit authorization model, independent review, and negative tests; this decision does not authorize it.
