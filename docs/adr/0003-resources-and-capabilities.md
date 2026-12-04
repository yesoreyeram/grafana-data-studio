# ADR-0003: Resources and capabilities are distinct

**Status:** Accepted direction

## Context

Discoverable objects and authorized executable operations have different lifecycles and security properties. Treating every table or metric as a tool would create a brittle, unbounded API.

## Decision

Model Connector, Connection, Resource, Capability, Contract, Invocation, Execution, Composition, and Policy as distinct concepts. A capability is a typed operation against a resource, not a resource itself and not an unrestricted proxy. Discovery is lazy, scoped, paginated, and records freshness, provenance, and partial results.

## Alternatives

* **A tool per table/metric/resource:** rejected because the operation catalog would grow with provider schema and conflate data with permitted actions.
* **Arbitrary SQL/URL proxy as the capability model:** rejected because it cannot provide a stable, bounded security contract.

## Consequences and gates

Contracts must bind a capability to validated inputs, a connection/resource scope, and an authorization decision. Tests must cover malformed parameters, stale resources, pagination, partial discovery, and object-level authorization. HTTP/OpenAPI and PostgreSQL are the initial provider types.
