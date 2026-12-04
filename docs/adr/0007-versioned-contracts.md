# ADR-0007: Versioned typed operation contracts

**Status:** Direction accepted; exact evolution rules open

## Context

Capabilities are consumed by Studio, CLI, MCP, and Grafana integrations. Unversioned or provider-specific ad hoc payloads make validation and compatibility unsafe.

## Decision

Publish immutable, versioned typed operation contracts with explicit input, output, and execution semantics. Contracts are tenant-private by default; publication does not make a contract public. Authorize each read, publish, and export action, including recipient/scope for sharing; redact sensitive fields and audit the actor, version, and recipient. Use JSON Schema and OpenAPI where applicable. Validate all invocation input and bounded output against the selected contract version. Preserve native SQL/PromQL only within reviewed, read-only semantics.

## Alternatives

* **Unversioned ad hoc JSON:** rejected because callers cannot reason about compatibility.
* **One contract per provider implementation detail:** rejected because it leaks internals and duplicates business logic.
* **Arbitrary executable or unrestricted query contract:** rejected for the initial read-only MVP.

## Consequences and gates

Decide schema dialect/version, compatibility policy, deprecation, error model, pagination/partial-result representation, API versioning, and publication/export authorization before publishing contracts. Add compatibility tests for older supported contracts and rejection of malformed or unsupported versions, unauthorized cross-tenant publication/export, and sensitive-field leakage.
