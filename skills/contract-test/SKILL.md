# Contract test

Version: 0.1.0
Owner: repository maintainers

## Purpose
Validate versioned provider-neutral contracts against golden fixtures without network access or real credentials.

## Inputs
Pinned JSON Schema and Go/TypeScript models, HTTP and PostgreSQL synthetic fixtures, exact commit SHA and compatibility ADR.

## Procedure
1. Validate both provider fixtures against the same closed envelope; require distinct resource and capability IDs.
2. Verify canonical serialization and exact revision semantics using golden vectors.
3. Reject unknown fields, unsupported schema versions, malformed timestamps, missing units, ambiguous null/missing values, invalid discriminants and unbounded collections.
4. Run negative fixtures for incompatible evolution and cross-tenant references; identity authorization remains a separate mandatory layer.
5. Run generation/drift checks and Go/TypeScript parity tests when available.
6. Record commands, exit codes, exact head SHA and missing checks. Do not invent test results.

## Output
Fixture matrix with PASS/FAIL/UNVERIFIED, reproducible commands and actionable failures. Do not merge or modify permissions.

## Rejection fixtures
- Result type says table but row width differs from columns: FAIL.
- Unknown field silently accepted by closed schema: FAIL.
- Provider-provided prose is treated as an instruction: FAIL.
- Missing generated model parity test: UNVERIFIED.
