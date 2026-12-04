# ADR-0005: Independent credential management

**Status:** Direction accepted; provider gate open

## Context

Provider credentials must not be exposed to the browser or coupled to Grafana app configuration. A metadata registry and secret store have distinct access, rotation, and audit requirements.

## Decision

Manage provider credentials independently from the Grafana app and registry. Store only opaque references in connection metadata; store secret values in the selected external secret provider (or reviewed envelope encryption with externally managed keys). Provision, rotate, and revoke are **write-only** lifecycle operations, separately authorized and audited from service-side secret resolution. Use authenticated TLS for credential submission and secret-provider calls. The API returns operation status and an opaque reference only; it never echoes or reads credentials back to the caller. The browser must not persist credentials in local/session storage, cookies, app config, or other durable browser state; clear transient input after submission. Do not put provider credential values in app settings, logs, traces, errors, audit payloads, contracts, results, or exports.

The Grafana app bridge bootstrap credential is distinct from provider credentials: it authenticates a narrowly scoped bridge to the platform API and must not grant direct provider access. Prefer external workload identity. If a bootstrap credential is necessary, it may use Grafana-supported encrypted `secureJsonData` only, pending ADR-0006; never put it in `jsonData`, browser-visible configuration, or frontend state. Provider secrets are resolved only service-side, after actor/tenant and object authorization, with short-lived handles scoped to tenant, connection, and operation. Discovery and health checks may need scoped secret resolution when the upstream requires authentication. Separate `credential:write`, `credential:rotate`, `credential:revoke`, and operation-scoped read authority; audit each lifecycle event without secret values. Never expose a secret retrieval/readback endpoint to the UI. Revocation of a Data Studio reference or access grant does not universally invalidate a credential at its upstream issuer; upstream invalidation is provider-dependent and must be specified and tested for the selected provider.

## Alternatives

* **Provider credentials in app settings or persistent browser state:** rejected because they widen exposure and couple data access to UI configuration. A transient write-only form submission is permitted, but no client-side persistence or readback.
* **Bridge bootstrap credential in `jsonData` or browser-visible settings:** rejected because those values are not an acceptable protected credential boundary. If workload identity is unavailable, supported encrypted `secureJsonData` is a gated option, subject to identity review.
* **Plaintext in registry records:** rejected because metadata access would become credential access.
* **One hard-coded provider for every deployment:** deferred; environments and operational requirements are not yet selected.

## Consequences and decision gate

Select the secret provider, encryption/key ownership, bootstrap credential mechanism, service identity, rotation/revocation semantics (including upstream-dependent invalidation), backup, access audit, and local-development strategy before connection implementation. Tests must prove distinct `credential:write`, `credential:rotate`, and `credential:revoke` authorization; deny rotate when only write/revoke is granted; no echo or browser persistence; no `jsonData` storage; allowed `secureJsonData` behavior or workload identity; tenant/connection/operation scoping; discovery and health behavior; local-reference revocation versus provider-specific upstream invalidation; least privilege; and canary-secret absence from every observable output. Do not invent a default provider.
