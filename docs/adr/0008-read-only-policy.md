# ADR-0008: Read-only initial capabilities

**Status:** Accepted direction

## Context

The first release needs useful discovery and bounded query workflows without the amplified impact of arbitrary mutations.

## Decision

Initial published capabilities are read-only. Apply least-privilege provider identities and provider-side controls in addition to contract-level validation. Arbitrary code, unrestricted proxying, and mutation operations are out of scope.

## Alternatives

* **Allow writes behind a UI warning:** rejected because warnings do not enforce policy.
* **Rely on query parsing alone:** rejected because parsing is not a sufficient side-effect control.

## Consequences and gates

PostgreSQL must use a read-only identity and read-only transaction where supported, bounded statement/transaction timeout, and tested denial of side effects. HTTP capabilities must use reviewed methods and destination policy. Any future write capability requires a new ADR, explicit authorization model, independent review, and negative tests; this decision does not authorize it.
