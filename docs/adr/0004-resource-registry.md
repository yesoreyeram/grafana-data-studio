# ADR-0004: Dedicated tenant-scoped resource registry

**Status:** Direction accepted; storage gate open

## Context

Connection and discovery metadata must be owned and queried by the platform with explicit tenant isolation. Grafana app configuration is not suitable as a connection registry, and Grafana's internal database is not a supported integration surface.

## Decision

The platform owns a dedicated, durable registry, separate from app settings and secret material. Registry records are tenant-scoped and every access is object-authorized. The storage engine and local-development mode are not selected here.

## Alternatives

* **Grafana app configuration:** rejected; it is not the registry and must not contain connection catalogs or bulk credentials.
* **Grafana internal database:** rejected; it assumes an unsupported internal API and couples the service to Grafana internals.
* **In-memory-only production registry:** rejected because it cannot meet durable registry requirements.

## Consequences and decision gate

Before persistence is implemented, review options for local development and shared deployment (including SQLite and PostgreSQL only if justified), migrations, encryption, tenant-scoped uniqueness/querying, backup/restore, concurrency, and operational ownership. Require cross-tenant negative tests and restore evidence for the selected design. No database is selected by this ADR.
