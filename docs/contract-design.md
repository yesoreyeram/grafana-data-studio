# Versioned contracts — initial design

Status: proposed #7 design, not yet a wire contract.

Use JSON Schema 2020-12 with a pinned schema identifier per version, closed object shapes and explicit extension policy. Generate TypeScript client models from the canonical schema and check Go/TS fixture parity in CI. No Grafana dependencies in domain contracts.

| Object | Required semantic fields |
|---|---|
| Connector | ID, protocol, revision |
| Connection | tenant-scoped ID, connector revision, metadata |
| Resource | connection ID, resource ID, kind, provenance, freshness |
| Capability | capability ID, resource binding, immutable revision, input/output contract, native dialect |
| Invocation | exact capability revision, resource ID, parameters, optional UTC time range |
| Policy | allowed operations, bounded budgets, revision |
| Execution | execution ID, status, timing, provenance, sanitized error |
| Result | discriminated table/time-series/JSON payload, completeness, warnings |

Tenant scope in stored metadata is not caller authority. Derive scope from verified identity; never accept tenant claims from invocation parameters. Keep credentials and secret references out of public wire objects. Published revisions are immutable. Reject unknown fields, incompatible type changes and unsupported versions. Define bounded bytes, nesting and collection sizes before decoding; reject duplicate keys and trailing JSON. Do not use floating point for arbitrary SQL decimals; represent exact decimals as strings with explicit logical type. Distinguish null from missing. Timestamps use RFC3339 UTC; units explicit. Cursors opaque and scope-bound.

## Validation matrix
HTTP JSON and PostgreSQL table fixtures must share the envelope. Negative cases: unknown fields, missing revision, wrong discriminant, mismatched row width, invalid timestamp, oversized input, cross-tenant references (authorization layer), incompatible schema changes. Canonical serialization must have a documented algorithm and golden vectors before hashing.

Remaining: schema files, Go/TS models, generation/drift checks, golden fixtures and executable tests. Coordinate shared fields with #8/#9 before persistence.
