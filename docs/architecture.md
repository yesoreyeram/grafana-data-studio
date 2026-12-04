# Grafana Data Studio architecture baseline

**Status:** Approved architectural direction; implementation and compatibility verification remain open.

**Scope:** M0 foundation for [issue #3](https://github.com/yesoreyeram/grafana-data-studio/issues/3), following the decisions approved in [epic #2](https://github.com/yesoreyeram/grafana-data-studio/issues/2).
**Security posture:** No production-readiness or Grafana compatibility claim. This document describes constraints and verification required before implementation. The registry engine and ownership of the executable Grafana spike are approved; implementation and verification gates remain open below.

## Goals and non-goals

Data Studio is a Grafana-first but Grafana-independent connectivity platform. It discovers resources, publishes versioned typed capabilities, and executes them consistently from Studio, CLI, MCP, and Grafana consumers. HTTP/OpenAPI and PostgreSQL are the initial providers. Execution is deterministic and does not require AI.

The initial MVP is read-only. Grafana core modifications, unrestricted proxying, arbitrary code execution, provider credentials in Grafana app settings, and direct access to Grafana's internal database are out of scope. A narrowly scoped bridge bootstrap credential is distinct: pending ADR-0006, it may use supported encrypted `secureJsonData` or external workload identity, never `jsonData` or browser-visible configuration.

## Approved direction

The following are design constraints, not implementation approvals:

1. A standalone, Grafana-independent Go runtime owns discovery and execution.
2. A Grafana app plugin is the management interface. Its backend is only a trusted identity bridge and management/preview adapter.
3. A data source plugin is an optional, separately packaged compatibility adapter, not a kernel dependency.
4. The platform owns a dedicated resource registry; app configuration is not the registry.
5. Provider credential management is independent of Grafana app configuration. A separate, narrowly scoped bridge bootstrap credential may use supported encrypted storage, pending ADR-0006.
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

### Logical modules and deployables

Logical modules are not separate deployables. The kernel, policy, contract validation, provider adapters, and API are packages/modules in one standalone service. Only the Grafana app backend executable, standalone platform executable, and supporting infrastructure are separate runtime components.

```mermaid
flowchart LR
  subgraph Plugin["Grafana app plugin package"]
    UI[Browser UI]
    Bridge[One app backend executable\nCallResource adapter]
    UI --> Bridge
  end
  subgraph Service["Standalone platform executable"]
    API[HTTP API]
    IAM[Identity and authorization module]
    Kernel[Discovery and execution kernel]
    Contracts[Contract validation module]
    HTTP[HTTP/OpenAPI adapter]
    SQL[PostgreSQL adapter]
    API --> IAM --> Kernel
    Kernel --> Contracts
    Kernel --> HTTP
    Kernel --> SQL
  end
  Registry[(Proposed PostgreSQL registry per issue 8)]
  Vault[(External secret provider)]
  Target[Authorized external targets]
  CLI[CLI / optional MCP gateway]
  Bridge -->|authenticated API| API
  CLI --> API
  Kernel --> Registry
  Kernel --> Vault
  HTTP --> Target
  SQL --> Target
```

The diagram shows trust paths and package boundaries, not selected products or implemented wiring. The app backend's bootstrap credential authenticates the bridge to the platform; it is not a provider credential and does not authorize arbitrary provider access. Its storage is unresolved: prefer external workload identity; if a credential is necessary, use only a Grafana-supported encrypted `secureJsonData` field, never `jsonData`, browser-visible settings, or frontend state. A separate data source, if added, is separately packaged and calls the same platform API.

## Authorization and request sequences

All management and execution paths start by authenticating the actor and deriving tenant scope from trusted identity. Requests fail closed if authentication, tenant derivation, object authorization, policy, or secret resolution fails. Never substitute a browser-supplied tenant ID, caller-selected secret reference, ambient platform privilege, or cached authorization decision. Load only metadata needed for the requested operation. Authorize the actor, tenant, connection, resource, capability, immutable contract version, and any dependencies before validating the execution plan. Validate the destination and current budgets before resolving any provider credential. Re-check revocation immediately before secret resolution and execution; in-flight revocation/cancellation semantics must be defined and tested. Identity and scheduled-caller mechanisms remain open gates; this is a required order of operations, not a chosen protocol.

### Management and connection metadata

```mermaid
sequenceDiagram
  actor Admin
  participant UI as Studio UI
  participant Bridge as App bridge
  participant API as Platform API
  participant IAM as Identity and authorization
  participant Registry
  Admin->>UI: Manage connection / metadata
  UI->>Bridge: Request (no provider credential)
  Bridge->>API: TLS request + bridge authentication
  API->>IAM: Authenticate actor; derive tenant
  IAM-->>API: Trusted actor and tenant
  API->>Registry: Load minimal tenant-scoped metadata
  Registry-->>API: Scoped record
  API->>IAM: Authorize manage on connection/dependencies
  IAM-->>API: Allow or deny
  API->>API: Validate change and policy
  API->>Registry: Commit metadata only
  API->>API: Emit redacted audit event
  API-->>UI: Redacted status (never credentials)
```

### Credential provision, rotation, and revocation

Provisioning, rotation, and revocation are write-only lifecycle operations, distinct from secret retrieval and execution. The browser submits a provider credential only to the authenticated bridge over TLS, with no browser storage or persistence; the UI clears the transient input after submission. The bridge sends it over authenticated TLS to the platform API. The API separately authorizes `credential:write`, `credential:rotate`, and `credential:revoke`; each action is audited without secret values. Responses contain only operation status and an opaque external secret reference, never secret material. Do not echo, read back, export, or store provider credentials in app settings, the registry, browser storage, logs, traces, errors, or audit payloads. The bridge's bootstrap credential is separately scoped to bridge authentication and must never be treated as a provider credential. Secret reads are service-side, short-lived, tenant/connection/operation-scoped resolutions after authorization; discovery and health checks may resolve credentials when their provider requires them. Revoking a Data Studio reference or access grant does not necessarily invalidate the credential at its upstream issuer; upstream revocation is provider-dependent and must be documented and tested for the chosen secret provider.

### Discovery and health check

Authenticate and derive tenant; load minimal connection metadata; authorize discovery/health on the connection and requested resource scope; validate destination and time/byte/page/concurrency budgets; re-check revocation; resolve a scoped provider secret only if required; execute a bounded read-only provider operation; return minimized/redacted metadata and emit an audit event. Failure at any step is closed, with no fallback to another tenant or ambient credentials.

```mermaid
sequenceDiagram
  actor User
  participant API as Platform API
  participant IAM as Identity and authorization
  participant Registry
  participant Policy
  participant Vault as Secret provider
  participant Adapter as Discovery/health adapter
  participant Target as External target
  User->>API: Discover or health check (connection/resource scope)
  API->>IAM: Authenticate actor; derive trusted tenant
  IAM-->>API: Actor and tenant
  API->>Registry: Load minimal connection/resource metadata
  Registry-->>API: Scoped metadata
  API->>IAM: Authorize discovery/health on connection and resource
  IAM-->>API: Allow or deny
  API->>Policy: Validate destination, scope and budgets
  Policy-->>API: Approved constrained plan
  API->>IAM: Re-check grants and revocation
  IAM-->>API: Current authorization or deny
  opt Provider requires authentication
    API->>Vault: Resolve discovery/health-scoped secret
    Vault-->>API: Short-lived secret material
  end
  API->>Adapter: Execute bounded read-only discovery/health
  Adapter->>Target: TLS / destination-policy-enforced connection
  Target-->>Adapter: Bounded metadata or health result
  Adapter-->>API: Minimized result and provenance
  API->>API: Redact and audit
  API-->>User: Authorized bounded response
```

### Preview

```mermaid
sequenceDiagram
  actor User
  participant API as Platform API
  participant IAM as Identity and authorization
  participant Registry
  participant Policy
  participant Vault as Secret provider
  participant Adapter as Provider adapter
  participant Target as External target
  User->>API: Preview (draft contract version, resource, parameters)
  API->>IAM: Authenticate actor; derive trusted tenant
  IAM-->>API: Actor and tenant
  API->>Registry: Load minimal scoped connection/resource/capability/version/dependencies
  Registry-->>API: Immutable scoped metadata
  API->>IAM: Authorize preview on each object and dependency
  IAM-->>API: Allow or deny
  API->>Policy: Validate invocation, plan, destination and current budgets
  Policy-->>API: Approved constrained plan
  API->>IAM: Re-check grants and revocation
  IAM-->>API: Current authorization or deny
  API->>Vault: Resolve scoped secret reference (only if required)
  Vault-->>API: Short-lived secret material
  API->>Adapter: Execute bounded read-only preview
  Adapter->>Target: TLS / destination-policy-enforced connection
  Target-->>Adapter: Bounded result
  Adapter-->>API: Result and provenance
  API->>API: Redact, audit and emit tenant-scoped diagnostics
  API-->>User: Authorized redacted preview
```

### Published execution

```mermaid
sequenceDiagram
  actor Caller
  participant API as Platform API
  participant IAM as Identity and authorization
  participant Registry
  participant Policy
  participant Vault as Secret provider
  participant Adapter as Provider adapter
  participant Target as External target
  Caller->>API: Execute exact published version, resource and parameters
  API->>IAM: Authenticate caller; derive trusted tenant
  IAM-->>API: Actor/service identity and tenant
  API->>Registry: Load minimal scoped connection/resource/capability/version/dependencies
  Registry-->>API: Immutable published metadata
  API->>IAM: Authorize execute on each object and dependency
  IAM-->>API: Allow or deny
  API->>Policy: Validate invocation, plan, destination and budgets
  Policy-->>API: Approved constrained plan
  API->>IAM: Re-check grants and revocation
  IAM-->>API: Current authorization or deny
  API->>Vault: Resolve execution-scoped secret reference (only if required)
  Vault-->>API: Short-lived secret material
  API->>Adapter: Execute bounded read-only operation
  Adapter->>Target: TLS / destination-policy-enforced connection
  Target-->>Adapter: Bounded result
  Adapter-->>API: Result and provenance
  API->>API: Redact, audit and emit tenant-scoped diagnostics
  API-->>Caller: Authorized redacted execution result
```

Preview and published execution share policy enforcement; preview is not a lower-privilege bypass. A published capability remains tenant-private by default. Published execution is authorized against its exact immutable version and its dependencies at invocation time. Do not reveal whether unauthorized tenant objects or versions exist. Define and test revocation behavior for both not-yet-started and in-flight work before implementation.

## Trust boundaries and data flows

| Boundary | Data crossing it | Required controls |
| --- | --- | --- |
| Browser ↔ Grafana | UI input, management requests, result previews; transient write-only credential submission when explicitly authorized | Browser receives no credential readback or provider secret after submission and must not persist input. Apply Grafana authorization and CSRF protections supported by the selected interface. |
| Grafana ↔ standalone API | Bridge bootstrap authentication, user context, management/execution request, bounded result | Authenticated TLS; prefer external workload identity, or use only supported encrypted `secureJsonData` for a narrowly scoped bootstrap credential; never put it in `jsonData` or browser-visible config. Keep it distinct from provider credentials; establish user identity only through a supported, validated mechanism; authorize each object/action in the API. Do not trust arbitrary forwarded identity or tenant headers. |
| Platform ↔ registry | Tenant-scoped metadata, references, internal URLs, SQL, schemas, caches | Tenant-scope every query and cache key; encrypt durable metadata; authorize access; use private-by-default publication; never store secret values. |
| Platform ↔ secret provider | Write-only provisioning/rotation/revocation; narrowly scoped read resolution | Authenticated TLS, separate write/read permissions and audit, opaque references, least-privilege service identity, no readback to browser or logs. |
| Platform ↔ external providers | Destinations, operation, scoped credentials, results | Apply egress policy at actual dial to **all** network adapters, including PostgreSQL; SSRF-safe resolution; TLS verification; least privilege; explicit operation allowlists; strict time, byte, row, and concurrency budgets. |
| Platform ↔ telemetry | Logs, traces, metrics, errors, execution diagnostics | Minimize and redact tenant data, URLs, SQL, schemas, results, identities, secret references, and credentials; tenant-scope access and retention; no high-cardinality or sensitive labels. |
| Platform ↔ backup/export recipient | Registry snapshots, tenant-approved exports | Encrypt and access-control backups; do not include secret values; authorize every export/publication; preserve tenant isolation and redaction; audit recipient, scope, and actor. |
| Administrators / CI ↔ source and artifacts | Source, dependencies, build credentials, packages | Least-privilege admin roles and CI permissions; pin reviewed dependencies/actions; no secrets on untrusted PRs; scan, sign, and control artifact publication. |
| Optional AI authoring ↔ metadata/results | Untrusted names, descriptions, schemas, provider output | Treat all provider text as data, never instructions. AI cannot choose authority, bypass authorization, or directly execute operations. AI is not required for execution. |

### Data classification

* **Public platform material:** connector implementation/schema that contains no tenant data. This does not make a connection or capability public.
* **Tenant-private by default:** drafts and published contracts, connection settings, internal URLs, SQL/query text, resource/schema metadata, discovery provenance, cache entries/keys, errors, execution diagnostics, and query results. Apply object-level authorization, tenant-scoped persistence/cache/telemetry, minimization, and redaction.
* **Restricted provider secrets:** provider credentials and secret-provider responses. Never persist in app config, registry, browser state/storage, logs, traces, errors, exports, or responses. Resolve only in service memory after authorization and clear/release promptly.
* **Restricted bridge authentication:** a bootstrap credential is not a provider secret and is not authorized to access provider systems. Prefer external workload identity. If necessary and supported, it may be stored only in Grafana's encrypted `secureJsonData`; never in `jsonData`, browser-visible configuration, or frontend state. Its use, rotation, and revocation remain subject to ADR-0006 identity design and audit.
* **Identity tokens:** do not persist in browser state, logs, traces, exports, or responses; use short-lived validated tokens according to the selected federation mechanism.
* **Explicitly shared/exported data:** publication beyond the owning tenant or export to a recipient is an explicit, separately authorized action with scope, redaction, audit, and recipient controls. No contract is public merely because it is published or versioned.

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

The initial topology is one modular Go service, not microservices, deployed separately from Grafana. A Grafana app plugin provides management and preview through its supported backend resource-call path. CLI and future MCP clients use the standalone API. The optional native data source compatibility adapter is a separate plugin package and talks to the same API; it does not duplicate kernel logic. Logical package/module structure and deployable boundaries are shown in the diagram above.

PostgreSQL is the approved engine for the durable registry in both production and local Docker Compose; SQLite is not an MVP alternative. Issue #8 prescribes PostgreSQL migrations, transactional CRUD, tenant-scoped keys, and persistence across restarts. The engine choice does not pre-approve a schema or implementation: #8 and #9 must jointly approve tenant scope, authorization predicates, object/dependency access, and fail-closed invariants before persistence implementation. Backup/restore and high-availability topology still require design and tests. Network policy must limit service egress to configured destinations and required identity/storage services.

## Resource and execution limits

The parent epic proposes initial budgets of a 10-second default and 60-second maximum deadline, five requests by default, 5 MiB per response, and 10,000 rows. These are proposed values, not implemented guarantees. The runtime design must also bound decoded bytes, pagination, concurrency, retries, and memory, propagate cancellation, and make partial results explicit. Retries are allowed only for operations proven safe. Validate or revise budgets using tests and benchmarks before API contracts or deployment defaults are frozen.

## Threat model

All risks below are high-priority design risks. Verification rows are required tests, not tests already implemented. Stable `SEC-*`, `RQ-*`, and `GATE-*` identifiers are used in the verification and ownership tables below. Owners are accountable engineering roles; assign named owners when implementation work is planned.

| ID / risk | Mitigation required | Required verification / test owner |
| --- | --- | --- |
| SEC-01 SSRF and DNS rebinding | Validate scheme, host, port, and resolved addresses against explicit destination policy; enforce policy at actual dial for HTTP and SQL; account for IPv4/IPv6 and mapped addresses; disable redirects by default or revalidate each hop; restrict network egress; deny metadata/link-local destinations by default. | Address allow/deny unit tests; DNS change between validation and dial; redirect-to-private and IPv6 tests; equivalent PostgreSQL dial-policy tests. **Owner:** Runtime/network security (#10, #12). |
| SEC-02 Tenant escape | Derive tenant from authenticated context; deny by default; authorize every object/dependency; tenant-scope registry queries, caches, secret references, telemetry, backups, and exports. | Cross-tenant negative tests for list/read/update/discovery/health/preview/execute, guessed IDs, cache collisions, schema/SQL/internal URLs, errors/diagnostics, secret resolution, and export. **Owner:** Identity and storage (#8, #9). |
| SEC-03 Confused deputy | Bind actor, tenant, action, connection, dependencies, and secret operation; never use ambient platform credentials on caller's behalf; re-check grants/revocation immediately before secret resolution and execution; constrain bridge bootstrap authority. | Forged tenant/actor, mismatched connection/secret, stale/revoked access, replay, and over-privileged bridge tests. **Owner:** Identity/API (#9, #14). |
| SEC-04 Credential lifecycle and exfiltration | TLS for provisioning and resolution; write-only provision/rotate/revoke path with no echo/readback/browser persistence; separate write/rotate/revoke/read authorization and audit; distinguish provider credentials from a narrowly scoped bridge bootstrap, stored only in supported encrypted `secureJsonData` if workload identity is unavailable; resolve short-lived scoped references only after authorization; redact by default. | Canary-secret tests over UI/browser storage/network responses, `jsonData`, `secureJsonData` behavior, registry, logs, traces, errors, audit, exports and backups; assert distinct write/rotate/revoke authorization, scoped discovery/health resolution, provider-specific upstream revocation behavior, and that audit records contain no values. **Owner:** Secret storage and identity (#8, #9, #14). |
| SEC-05 Prompt injection | AI is not in execution or authorization; treat resource metadata, descriptions, schemas, errors, and results as untrusted data; validate authoring output and require explicit authorized publication. | Injection fixtures; assert no permission/operation change; validate malformed or unsafe generated contracts are rejected. **Owner:** Product security / authoring (#20). |
| SEC-06 SQL and HTTP side effects | Do not equate HTTP GET with safety. Permit only reviewed, explicitly allowlisted HTTP operations; constrain methods, destinations, redirects, and side-effect semantics. For PostgreSQL require least-privilege upstream roles and read-only transactions where supported, allowlisted query forms, conservative function policy, one statement, and strict budgets. SQL read-only mode is not proof that functions or external effects are harmless. | HTTP method/redirect and unexpected-side-effect tests. Disposable PostgreSQL tests for writes, DDL, data-modifying CTEs, multiple statements, disallowed/volatile or external-effect functions, privilege escalation, cancellation, and unchanged fixtures. Record residual risk that privileged or misclassified upstream functions may cause external effects; exclude unknown functions and require owner review for allowlist changes. **Owner:** HTTP and PostgreSQL adapters (#10, #12). |
| SEC-07 Denial of service | Bound request rates, concurrency, execution time, decoded bytes, rows, pages, cache size, and in-flight work; cancel promptly; use bounded queues; avoid unsafe retries. | Slow/oversized/paginated/concurrent responses, cache exhaustion, cancellation, and exact budget tests. **Owner:** Runtime/reliability (#10, #19). |
| SEC-08 Supply-chain compromise | Pin dependencies and CI actions; least-privilege CI; protect build/release credentials; do not expose secrets to untrusted PRs; review dependency licenses/advisories; reproducible builds and signed artifacts/SBOM before release. | Dependency/license/secret scans, pinned-action and permission checks, untrusted-PR secret test, reproducible build and artifact verification. **Owner:** Build/release engineering (#4, #21). |
| SEC-09 Backup and restore exposure | Encrypt backups, restrict and audit access, separate keys, exclude secret values, retain tenant boundaries, and verify restore process does not broaden access. | Restore integration tests with two tenants and canary values; backup access and encryption review. **Owner:** Storage operations (#8). |
| SEC-10 Telemetry and diagnostics leakage | Minimize and redact URL/query strings, SQL, schema, errors, identities, results, tenant IDs, and secret references; restrict telemetry readers and retention. | Canary data in all error, log, trace, metric, and cancellation paths; assert redaction and tenant authorization. **Owner:** Observability (#19). |
| SEC-11 Unauthorized publication/export | Default contracts to tenant-private; require separate authorization and explicit scope for cross-tenant publication/export; redact sensitive fields; audit actor, recipient, and version. | Negative tests for unauthorized publish/export, guessed version, recipient mismatch, sensitive-field redaction, and revocation. **Owner:** Identity and API (#9, #13, #14). |
| SEC-12 Administrative/CI compromise | Separate repository/admin/deployment roles; review protected changes; minimize workflow token permissions; pin actions; control deployment and secret-provider administration. | Permission review, workflow policy checks, protected-branch and release approval evidence; simulated unauthorized deployment denied. **Owner:** Build/release and platform operations (#4, #21). |

## Grafana compatibility and packaging spike

**Spike result (public-source inspection, 2026-12-04):**

* Grafana's `plugin-tools` app template emits an app `plugin.json` with `backend: true` and an `executable` when a backend is selected: [template at commit `89ce9f3`](https://github.com/grafana/plugin-tools/blob/89ce9f3147f179042ec47388c3afb788df4af3ab/packages/create-plugin/templates/app/src/plugin.json).
* The generated backend app implements `backend.CallResourceHandler`: [template backend at the same commit](https://github.com/grafana/plugin-tools/blob/89ce9f3147f179042ec47388c3afb788df4af3ab/packages/create-plugin/templates/backend-app/pkg/plugin/app.go). The plugin-tools guide documents the app backend resource handler: [guide at the same commit](https://github.com/grafana/plugin-tools/blob/89ce9f3147f179042ec47388c3afb788df4af3ab/docusaurus/docs/how-to-guides/app-plugins/add-backend-component.md).
* A plugin-tools generator test references `grafana-plugin-sdk-go v0.285.0`: [test at the same commit](https://github.com/grafana/plugin-tools/blob/89ce9f3147f179042ec47388c3afb788df4af3ab/packages/create-plugin/src/codemods/utils.goMod.test.ts). This is historical generator evidence; the #4 scaffold now pins v0.303.1 for build/package work, not as a Grafana-version-validated pin.
* The SDK defines `backend.CallResourceHandler`: [SDK source at commit `8563694`](https://github.com/grafana/grafana-plugin-sdk-go/blob/8563694e04687b2c94eb268992c089a902a18e7a/backend/resource.go).

This confirms public interface/source evidence only; it does **not** prove Grafana install or identity compatibility. Issue #4 now builds and packages the minimal app with one backend executable and records the pinned build matrix; it does not install the package or exercise authenticated `CallResource`. Issue [#14](https://github.com/yesoreyeram/grafana-data-studio/issues/14) owns installation on the selected minimum/current Grafana versions, identity propagation, and negative identity tests. Do not rely on Grafana internal APIs or nested plugin backends. Compatibility remains unverified until #14 passes.

## Requirements-to-verification map

| Requirement ID | Requirement | Design location | Verification ID and required evidence |
| --- | --- | --- | --- |
| RQ-01 | Standalone runtime; thin app bridge; optional separately packaged data source | ADR-0001/0002; deployment diagrams | GATE-01: generated backend build/install and authenticated CallResource test; SEC-03 bridge privilege-negative test. |
| RQ-02 | Resources and capabilities remain separate; initial HTTP/OpenAPI and PostgreSQL providers | ADR-0003; domain model | TST-01: contract/unit tests for distinct IDs and typed validation; provider discovery/execution integration tests. |
| RQ-03 | Durable tenant-scoped registry; private metadata; no secret values in records | ADR-0004/0005; classification | SEC-02/09: guessed-ID tenant negatives, persistence, encryption, cache isolation, backup/restore. |
| RQ-04 | Write-only provider credential lifecycle; separate bootstrap auth with supported encrypted storage or workload identity | ADR-0005/0006; credential flow | SEC-04: no-echo/no-browser-persistence, `jsonData` prohibition, `secureJsonData`/workload-identity check, scoped read, distinct write/rotate/revoke authorization, provider-dependent upstream revocation, canary-redaction, audit. |
| RQ-05 | Trusted identity and per-object authorization before secret resolution | ADR-0006; authorization sequences | SEC-02/03/04: forged/missing/revoked identity, cross-tenant, object/dependency, secret-resolution order, fail-closed tests. |
| RQ-06 | Tenant-private immutable versioned contracts; explicit publication/export authorization | ADR-0007; data classification | SEC-11/TST-02: schema/version compatibility, unauthorized publication/export, redaction and recipient-scope tests. |
| RQ-07 | Initial operations are read-only by reviewed allowlist and upstream least privilege | ADR-0008; SEC-06 | TST-03: HTTP side-effect negatives; PostgreSQL write/DDL/CTE/multi-statement/function negatives and unchanged fixtures. |
| RQ-08 | Every network adapter, including SQL, enforces destination policy | Threat model SEC-01 | TST-04: dial-time DNS/redirect/private-address cases for HTTP and PostgreSQL; egress-policy evidence. |
| RQ-09 | Bounded operations, cancellation, redaction, and tenant-scoped telemetry | SEC-07/10; budgets | TST-05: limits/load/cancel tests; canary redaction tests for errors, logs, traces, metrics, and diagnostics. |
| RQ-10 | Reproducible, reviewed dependencies, licensing, builds, and release | ADR-0009/0010; SEC-08/12 | TST-06: pinned-tool/action review, dependency/license/secret scans, untrusted-PR secret isolation, reproducible build. |

## Decisions still gated

The following table distinguishes approved architecture/scope decisions from open implementation and verification gates. The owner recorded the approvals in #2, #3, #4, #8, #9, and #14 on 2026-12-04; approval does not mean a gate has passed.

| Gate | Decision / exit criteria | Proposed owner issue(s) | Required approval / dependency |
| --- | --- | --- | --- |
| GATE-01 Grafana packaging and identity compatibility | Build/package minimal app with one backend and record the pinned build matrix. Install on selected minimum/current Grafana; exercise authenticated CallResource to separate API; deny missing, expired, forged, cross-tenant, and unauthorized identity; record versions, commands, results, and CI evidence. | #4 build/package/version evidence; #14 install/CallResource/negative identity evidence | **Build/package evidence must be verified and recorded by #4 before this gate is considered delivered.** Installation and identity verification remain open in #14; compatibility remains unverified. |
| GATE-02 Joint tenant-scope and authorization-predicate design | Agree tenant derivation, tenant-scoped keys, object/dependency authorization predicates, and fail-closed behavior before protected persistence begins. Registry engine is approved as PostgreSQL for production and local Docker Compose; no SQLite MVP alternative. | Joint design review in #8 and #9, recorded in their issue/ADR | **PostgreSQL/local Compose approved.** This does not pre-approve schema or implementation. Joint security design approval still precedes #8 persistence; #9 remains implementation-dependent on #8. |
| GATE-03 Identity federation and protected-route activation | Select supported identity federation, actor/tenant mapping, revocation, scheduled identity, and access matrix; prove fail-closed behavior. Implement registry in #8, then identity/auth in #9 per dependency order. Keep protected routes disabled until both #8 registry and #9 authorization acceptance criteria pass. | #8 registry implementation, then #9 identity/auth implementation; app validation in #14 | Joint design approval GATE-02 precedes #8 implementation. #9 follows #8 as tracked; no protected route is enabled until both pass. No Grafana internal APIs. |
| GATE-04 Secret provider and lifecycle | Select external secret manager or reviewed envelope encryption with externally managed keys; define write-only provision/rotate/revoke, scoped reads, upstream-dependent invalidation, audit, backup and local fixtures. | #8; security boundary in #9 | Approve ADR-0005 provider/lifecycle details before credential implementation. |
| GATE-05 Read-only provider policy | Specify HTTP operation allowlist and PostgreSQL query/function policy, upstream roles, egress controls, and residual-risk acceptance; pass SEC-06 tests. | #10 HTTP/runtime, #12 PostgreSQL | Security review before enabling provider execution. |
| GATE-06 Contract evolution and publication | Define schema compatibility/versioning and tenant-private publication/export authorization; pass TST-02. | #7 contracts; #13 publication/CLI | Resolve before publishing externally consumable versions. |
| GATE-07 Dependency, licensing, and artifact release | Pin compatible toolchain/actions, inventory licenses, define signing/distribution and untrusted-PR protections. | #4, #21 | Complete before release artifacts; no unsupported version claim. |

Approved sequence: (1) #3 records tenant, authorization-before-secret, and fail-closed invariants; (2) #8 storage and #9 identity owners jointly review and approve tenant scope and authorization predicates in parallel, before either implementation; (3) after that design approval, #8 implements the durable PostgreSQL registry and secret lifecycle; (4) #9 implements trusted identity and per-object authorization after #8, as required by its dependency; (5) do not enable protected routes until both #8 registry and #9 authorization acceptance criteria pass; only then proceed with protected execution adapters and the #14 app bridge. This sequence preserves the approved architecture and issue dependency order. The executable Grafana spike is tracked separately in #4/#14 as described in GATE-01.

Other open decisions include verified minimum/current Grafana support matrix, plugin signing/distribution, future SDK/tool upgrades, secret-provider selection, identity protocol and scheduled-caller semantics, contract evolution rules, private connectivity, API compatibility, backup topology, and residual PostgreSQL function risk. Cite supported public interfaces; do not assume Grafana internal APIs.

## Limitations, security impact, and rollback

The scaffold adds an unauthenticated `GET /healthz`, a fixed local mock API, a Grafana app shell, and one app-backend executable. No persistence, identity federation, authorization, credentials, or provider execution is implemented. All app `CallResource` requests return `503`, and no protected platform routes exist. The local Compose PostgreSQL uses trust authentication and is not connected to the platform; Compose ports are loopback-bound and the unsigned-plugin setting is development-only. These checks do not implement the mitigations in this architecture. Until the remaining verification gates pass, do not claim production readiness, tenant isolation, read-only enforcement, or Grafana-version compatibility.

There is no deployed state to migrate or roll back. If implementation later adopts a different registry, secret provider, identity flow, or contract, update the affected ADR and document migration, rollback, and data-retention behavior before rollout. Changes to these approved directions require explicit architecture review.
