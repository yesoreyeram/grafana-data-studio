# ADR-0001: Standalone Grafana-independent runtime

**Status:** Accepted direction

## Context

Discovery, policy, and execution must be reusable by Studio, CLI, MCP, and Grafana consumers without making Grafana a runtime dependency. A Grafana plugin-only implementation would couple every client to Grafana and its release lifecycle.

## Decision

Build a standalone, modular Go service for the platform API and execution kernel. Keep Grafana-specific integration at plugin boundaries. Start as one service, not speculative microservices. Do not modify Grafana core.

## Alternatives

* **Grafana plugin contains the whole platform:** rejected because non-Grafana clients would depend on Grafana and plugin packaging.
* **Microservices from the start:** rejected because the initial scope does not justify distributed operational and security complexity.

## Consequences and gates

The service must define and secure its own API, identity, registry, secrets, and deployment. The API and service topology remain to be designed and tested. Keep one authoritative execution/policy implementation; bridge code must not duplicate it. See the [Grafana compatibility spike](../architecture.md#grafana-compatibility-and-packaging-spike).
