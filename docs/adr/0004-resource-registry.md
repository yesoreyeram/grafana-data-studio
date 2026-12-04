# ADR-0004: Dedicated tenant-scoped resource registry

**Status:** Accepted — PostgreSQL for local Compose and production

## Context

Connection and discovery metadata must be owned and queried by the platform with explicit tenant isolation. Grafana app configuration is not suitable as a connection registry, and Grafana's internal database is not a supported integration surface.

## Decision

The platform owns a dedicated, durable registry, separate from app settings and secret material. Registry records are tenant-scoped and every access is object-authorized. PostgreSQL is the registry engine for both local development (through Docker Compose) and production; there is no SQLite alternative in the MVP. This decision is explicitly approved in the parent epic and tracked in #2, #3, #4, and #8. It does not approve an implementation or waive tenant-isolation, authorization, migration, backup, or restore gates.

## Alternatives

* **Grafana app configuration:** rejected; it is not the registry and must not contain connection catalogs or bulk credentials.
* **Grafana internal database:** rejected; it assumes an unsupported internal API and couples the service to Grafana internals.
* **In-memory-only production registry:** rejected because it cannot meet durable registry requirements.
* **SQLite as the production or local registry:** rejected for the MVP; using PostgreSQL locally via Compose keeps behavior aligned with production.

## Consequences and decision gate

Before persistence is implemented, #8 and #9 must jointly approve tenant scope, tenant keys, authorization predicates, object/dependency access, and fail-closed invariants. This joint design review may proceed in parallel; #8 and #9 implementation must follow their tracked dependency order, with #8 registry implementation before #9 identity/authorization implementation. Keep protected routes disabled until both issues' acceptance criteria pass. Require cross-tenant negative tests and restore evidence. The approved engine choice does not pre-approve schema, provider credentials, authorization implementation, or operational topology.
