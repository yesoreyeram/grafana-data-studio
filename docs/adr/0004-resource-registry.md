# ADR-0004: Dedicated tenant-scoped resource registry

**Status:** Dedicated registry accepted; PostgreSQL alignment proposed for owner review

## Context

Connection and discovery metadata must be owned and queried by the platform with explicit tenant isolation. Grafana app configuration is not suitable as a connection registry, and Grafana's internal database is not a supported integration surface.

## Decision

The platform owns a dedicated, durable registry, separate from app settings and secret material. Registry records are tenant-scoped and every access is object-authorized. Issue #8 explicitly specifies PostgreSQL migrations, transactional CRUD, tenant-scoped unique keys, and persistence across restarts. This ADR proposes PostgreSQL for the durable production registry to reconcile with #8; owner approval is pending. Local-development mode remains open.

## Alternatives

* **Grafana app configuration:** rejected; it is not the registry and must not contain connection catalogs or bulk credentials.
* **Grafana internal database:** rejected; it assumes an unsupported internal API and couples the service to Grafana internals.
* **In-memory-only production registry:** rejected because it cannot meet durable registry requirements.
* **SQLite as the production registry:** not selected; it is not the storage direction proposed by issue #8.

## Consequences and decision gate

Owner approval is required for the PostgreSQL alignment proposal. Before persistence is implemented, #8 and #9 must jointly review tenant keys, authorization predicates, object/dependency access, migrations, encryption, backup/restore, concurrency, and operational ownership. #8 may design its schema in parallel with #9's identity/access design, but must not implement persistence until tenant and authorization invariants are agreed. Require cross-tenant negative tests and restore evidence. This proposal does not change the approved architecture direction or silently revise issue #8.
