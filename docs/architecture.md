# Grafana Data Studio architecture baseline

**Status:** Approved architectural direction; implementation and technical gates remain open.  
**Scope:** M0 foundation for [issue #3](https://github.com/yesoreyeram/grafana-data-studio/issues/3), following the decisions approved in [epic #2](https://github.com/yesoreyeram/grafana-data-studio/issues/2).  
**Security posture:** No production-readiness claim. This document describes constraints and verification required before implementation.

## Goals and non-goals

Data Studio is a Grafana-first but Grafana-independent connectivity platform. It discovers resources, publishes versioned typed capabilities, and executes them consistently from Studio, CLI, MCP, and Grafana consumers. HTTP/OpenAPI and PostgreSQL are the initial providers. Execution is deterministic and does not require AI.

The initial MVP is read-only. Grafana core modifications, unrestricted proxying, arbitrary code execution, credentials in Grafana app settings, and direct access to Grafana's internal database are out of scope.

## Approved direction

The following are design constraints, not implementation approvals:

1. A standalone, Grafana-independent Go runtime owns discovery and execution.
2. A Grafana app plugin is the management interface. Its backend is only a trusted identity bridge and management/preview adapter.
3. A data source plugin is an optional, separately packaged compatibility adapter, not a kernel dependency.
4. The platform owns a dedicated resource registry; app configuration is not the registry.
5. Credential management is independent of Grafana app configuration.
6. Resources and capabilities are distinct first-class domain concepts.
7. HTTP/OpenAPI and PostgreSQL are the first providers.
8. Execution is deterministic; AI is optional authoring only.
9. Initial published capabilities are read-only.
10. Grafana core is not modified.

See [the ADRs](adr/README.md) for alternatives, consequences, and unresolved gates.

## Context and containers

```mermaid
flowchart LR
  Admin[Administrator / Studio user]
  Client[CLI / MCP client / Grafana consumer]
  subgraph Grafana["Grafana deployment — trust boundary"]
    UI[Data Studio app UI]
    Bridge[App plugin backend\nCallResource identity bridge]
    DS[Optional data source plugin\nseparately packaged]
    UI --> Bridge
  end
  subgraph Platform["Data Studio deployment — separate trust boundary"]
    API[Standalone Go API]
    Kernel[Discovery and execution kernel]
    Registry[(Tenant-scoped resource registry)]
    Secrets[Independent secret provider]
    HTTP[HTTP / OpenAPI adapter]
    PG[PostgreSQL adapter]
    API --> Kernel
    Kernel --> Registry
    Kernel --> Secrets
    Kernel --> HTTP
    Kernel --> PG
  end
  External[Customer systems]
  Admin --> UI
  Bridge -->|Authenticated management and preview requests| API
  Client --> API
  DS -. optional consumer .-> API
  HTTP --> External
  PG --> External
```

The app backend is not the platform runtime. Each Grafana plugin package has at most its own backend executable; do not bundle a second platform daemon as a nested data source backend. The platform API is deployed independently. The app backend uses Grafana's supported resource-call interface to make server-side requests and must not become an alternate policy or execution engine.

## Request sequence

```mermaid
sequenceDiagram
  actor User
  participant UI as Studio UI
  participant Bridge as Grafana app backend
  participant API as Standalone API
  participant Auth as Identity and authorization
  participant Store as Registry / secret provider
  participant Adapter as Provider adapter
  participant Target as External system

  User->>UI: Manage connection / inspect / preview
  UI->>Bridge: CallResource request (no secret)
  Bridge->>API: Request with server-verified identity context
  API->>Auth: Authenticate actor; resolve tenant from trusted context
  Auth-->>API: Authorized actor, tenant, action
  API->>Store: Load tenant-scoped connection and secret reference
  Store-->>API: Connection metadata and scoped secret handle
  API->>Adapter: Execute typed, bounded operation
  Adapter->>Target: TLS request / read-only database query
  Target-->>Adapter: Bounded response
  Adapter-->>API: Result and provenance
  API-->>Bridge: Redacted result
  Bridge-->>UI: Response
  UI-->>User: Result / trace metadata
```

Identity federation and how Grafana identity reaches the standalone API are unresolved design gates. The sequence is a required trust property, not a claim that a particular header, token exchange, or Grafana internal API is available. The API must reject caller-supplied tenant identifiers as proof of tenancy.

## Trust boundaries and data flows

| Boundary | Data crossing it | Required controls |
| --- | --- | --- |
| Browser ↔ Grafana | UI input, management requests, result previews | Browser receives no provider credentials or secret values. Apply Grafana authorization and CSRF protections supported by the selected interface. |
| Grafana ↔ standalone API | Actor context, tenant scope, management/execution request, bounded result | Authenticate service-to-service traffic; establish identity through a supported, validated mechanism; authorize each object/action in the API. Do not trust arbitrary forwarded identity or tenant headers. |
| Platform ↔ registry / secret provider | Tenant-scoped metadata, secret references/handles | Separate metadata from secret material; enforce tenant scoping at read and write; encrypt durable data and protect provider access. Backend selection is gated by ADR-0004/0005. |
| Platform ↔ external provider | Destination, operation, provider credential, result | Egress restrictions; SSRF-safe resolution and dialing; TLS verification; least privilege; read-only SQL; strict time, byte, row, and concurrency budgets. |
| Optional AI authoring ↔ metadata/results | Untrusted names, descriptions, schemas, provider output | Treat all provider text as data, never instructions. AI cannot choose authority, bypass authorization, or directly execute operations. AI is not required for execution. |

### Data classification

* **Public/configuration:** connector schemas and published capability contracts.
* **Tenant metadata:** connection settings, resource identifiers and discovery provenance; isolate by tenant and apply object-level authorization.
* **Sensitive:** provider credentials and identity tokens; store only in the independently selected secret provider, never in app configuration, browser state, logs, traces, or exports.
* **Potentially sensitive output:** query results, provider errors, and resource metadata; minimize, bound, redact, and apply tenant access controls.

## Domain model

| Entity | Meaning and invariant |
| --- | --- |
| Connector | Protocol/provider definition (for example HTTP/OpenAPI or PostgreSQL); not an authorized connection. |
| Connection | Tenant-scoped, authorized instance of a connector; references credentials without embedding them in published contracts. |
| Resource | Discoverable object belonging to a connection (for example an API resource or database object); discovery is lazy, paginated, scoped, and records freshness/provenance and partial results. |
| Capability | Typed operation executable against a resource. It is not the resource itself and is never an unrestricted proxy or a tool per table/metric. |
| Contract | Versioned input/output schema and operation semantics for a capability. |
| Invocation | A request for a specific contract version, resource, and validated parameters. |
| Execution | Bounded invocation with status, provenance, redacted diagnostics, and cancellation behavior. |
| Composition | Bounded directed acyclic graph of capabilities; later milestone, not required for initial execution. |
| Policy | Authorization, destination, read-only, and resource-budget rules applied before and during execution. |

## Deployment topology

The initial topology is one modular Go service, not microservices, deployed separately from Grafana. A Grafana app plugin provides management and preview through its supported backend resource-call path. CLI and future MCP clients use the standalone API. The optional native data source compatibility adapter is a separate plugin package and talks to the same API; it does not duplicate kernel logic.

The service uses a durable, tenant-aware registry and an independent secret provider. Their concrete products, local-development mode, backup/restore, and high-availability topology are open decisions. No claim is made that SQLite or PostgreSQL is selected for registry persistence. Network policy should limit service egress to configured destinations and required identity/storage services. Production deployment, availability, and recovery targets require an explicit failure model and evidence before production claims.

## Resource and execution limits

The parent epic proposes initial budgets of a 10-second default and 60-second maximum deadline, five requests by default, 5 MiB per response, and 10,000 rows. These are proposed values, not implemented guarantees. The runtime design must also bound decoded bytes, pagination, concurrency, retries, and memory, propagate cancellation, and make partial results explicit. Retries are allowed only for operations proven safe. Validate or revise budgets using tests and benchmarks before API contracts or deployment defaults are frozen.

## Threat model

All risks below are high-priority design risks. Verification rows are required tests, not tests already implemented. Owners are accountable engineering roles; assign named owners when implementation work is planned.

| Risk | Mitigation required | Required verification / test owner |
| --- | --- | --- |
| SSRF and DNS rebinding | Validate scheme, host, port, and resolved addresses against explicit destination policy; enforce policy at actual dial; account for IPv4/IPv6 and mapped addresses; disable redirects by default or revalidate every hop; restrict egress; never permit metadata/link-local destinations by default. | Unit tests for address parsing and allow/deny rules; integration test where DNS changes between validation and dial; redirect-to-private and IPv6 cases. **Owner:** Runtime/network security. |
| Tenant escape | Derive tenant from authenticated context; deny by default; authorize every connection/resource/capability/invocation; tenant-scope registry queries, cache keys, secret handles, and traces. | Cross-tenant negative tests for list/read/update/discovery/execute, cache collisions, and secret resolution. **Owner:** Identity and storage. |
| Confused deputy | Bind actor, tenant, action, connection, and credential reference; do not use ambient platform credentials on a caller's behalf; re-check authorization at execution time; constrain bridge permissions. | Tests for forged tenant/actor headers, mismatched connection and secret ownership, and replayed/stale identity context. **Owner:** Identity and API. |
| Credential exfiltration | Keep credentials out of browser, app settings, registry records, contracts, logs, traces, errors, and exports; resolve secret references only at execution; use TLS and provider-specific least privilege; redact by default. | Canary-secret tests over responses/logging/traces; authorization tests for secret handles; export and error-path review. **Owner:** Secret storage and observability. |
| Prompt injection | Do not use AI in execution or authorization; treat resource metadata, descriptions, schemas, and results as untrusted data; validate all authoring output against contracts and require explicit publication/review. | Injection fixtures in metadata/results; assert no operation or permission changes and schema validation rejects unsafe generated contracts. **Owner:** Product security / authoring. |
| SQL side effects | Use dedicated least-privilege read-only database identities and read-only transactions where supported; allow only reviewed read operations; enforce statement/transaction timeouts and row/byte limits; parser checks are defense-in-depth, not the sole control. | Integration tests against a disposable database prove writes/DDL/multiple statements are denied and data is unchanged; cancellation and limit tests. **Owner:** PostgreSQL adapter. |
| Denial of service | Bound request rates, concurrency, execution time, decoded bytes, rows, pages, and in-flight work; cancel promptly; use bounded queues; avoid unsafe automatic retries. | Load/negative tests for oversized, slow, paginated, and concurrent responses; cancellation and resource-budget assertions. **Owner:** Runtime/reliability. |
| Supply-chain compromise | Pin dependencies and CI actions; maintain lockfiles/checksums; review licenses and vulnerability advisories; scan secrets; produce reproducible builds and later signed artifacts/SBOM before release. | Dependency/license/secret scans, pinned-action check, clean build, and release-artifact verification. **Owner:** Build/release engineering. |

## Grafana compatibility and packaging spike

**Spike result (public-source inspection, 2026-12-04):**

* Grafana's `plugin-tools` app template emits an app `plugin.json` with `backend: true` and an `executable` when a backend is selected: [template at commit `89ce9f3`](https://github.com/grafana/plugin-tools/blob/89ce9f3147f179042ec47388c3afb788df4af3ab/packages/create-plugin/templates/app/src/plugin.json).
* The generated backend app implements `backend.CallResourceHandler`: [template backend at the same commit](https://github.com/grafana/plugin-tools/blob/89ce9f3147f179042ec47388c3afb788df4af3ab/packages/create-plugin/templates/backend-app/pkg/plugin/app.go). The plugin-tools guide documents the app backend resource handler: [guide at the same commit](https://github.com/grafana/plugin-tools/blob/89ce9f3147f179042ec47388c3afb788df4af3ab/docusaurus/docs/how-to-guides/app-plugins/add-backend-component.md).
* A plugin-tools generator test references `grafana-plugin-sdk-go v0.285.0`: [test at the same commit](https://github.com/grafana/plugin-tools/blob/89ce9f3147f179042ec47388c3afb788df4af3ab/packages/create-plugin/src/codemods/utils.goMod.test.ts). This is a candidate observed in the generator, not a selected or Grafana-version-validated pin.
* The SDK defines `backend.CallResourceHandler`: [SDK source at commit `8563694`](https://github.com/grafana/grafana-plugin-sdk-go/blob/8563694e04687b2c94eb268992c089a902a18e7a/backend/resource.go).

This confirms a supported app-backend/resource-call surface and executable metadata exist in the public tooling. It does **not** prove a specific Grafana minimum version, a compatible SDK pin, or a runnable end-to-end package for this product. The repository has no plugin scaffold or Grafana target to build against. Before implementation, create a disposable compatibility spike against the selected minimum and current supported Grafana versions: generate an app with the official tool, pin the SDK, build and launch its one backend executable, exercise a `CallResource` endpoint, package/install it, and verify an authenticated request to a separately running standalone API. Record exact tool, Grafana, SDK, and packaging versions and negative identity/authorization results. Do not rely on Grafana internal APIs or nested plugin backends. This is a blocking gate for the plugin integration, not permission to bypass security review.

## Requirements-to-verification map

| Requirement | Design location | Verification before implementation is accepted |
| --- | --- | --- |
| Independent runtime; app bridge; optional data source | ADR-0001/0002; containers and topology | Compatibility spike above; install app package; verify bridge cannot execute outside API policy. |
| Resource/capability separation and initial providers | ADR-0003; domain model | Contract/unit tests proving distinct IDs, typed validation, HTTP/OpenAPI and PostgreSQL discovery/execution paths. |
| Dedicated registry and separate secrets | ADR-0004/0005 | Tenant-isolation, encryption, backup/restore, secret redaction, and rotation tests for selected providers. |
| Identity federation and per-object authorization | ADR-0006; trust boundaries | Forged/missing/stale identity and cross-tenant negative tests; document selected identity flow before route implementation. |
| Versioned contracts | ADR-0007 | Schema compatibility tests for accepted/rejected versions and malformed inputs. |
| Read-only initial capabilities | ADR-0008 | Provider integration tests verify writes/side effects are rejected and read-only identity is enforced. |
| Dependency, license, and artifact policy | ADR-0009/0010 | Dependency/license/secret scans, reproducible build, and documented distribution/license review. |
| Threat mitigations | Threat model table | Implement every listed test before claiming the corresponding risk addressed; assign named owner in implementation PR. |

## Decisions still gated

Do not begin irreversible storage or identity work until ADR-0004/0005/0006 gates are reviewed. Also open: minimum/current Grafana support matrix and signing/distribution, concrete registry and secret provider, trusted identity federation and scheduled-caller semantics, contract evolution rules, private connectivity, API compatibility, and exact compatible dependency/tool versions. Decisions must cite supported public interfaces; no internal Grafana API is assumed.

## Limitations, security impact, and rollback

This change documents an architecture only; it adds no executable code, API, persisted data, or credential handling. It therefore changes no runtime security posture and provides no test evidence that mitigations are implemented. Until the verification gates pass, do not claim production readiness, tenant isolation, read-only enforcement, or Grafana-version compatibility.

There is no deployed state to migrate or roll back. If implementation later adopts a different registry, secret provider, identity flow, or contract, update the affected ADR and document migration, rollback, and data-retention behavior before rollout. Changes to these approved directions require explicit architecture review.
