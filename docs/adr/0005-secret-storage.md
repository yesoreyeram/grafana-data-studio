# ADR-0005: Independent credential management

**Status:** Direction accepted; provider gate open

## Context

Provider credentials must not be exposed to the browser or coupled to Grafana app configuration. A metadata registry and secret store have distinct access, rotation, and audit requirements.

## Decision

Manage credentials independently from the Grafana app and registry. Store references in connection metadata; resolve secret material only in the execution path using a tenant- and connection-scoped handle. Never include secret values in contracts, results, logs, traces, or exports.

## Alternatives

* **Credentials in app settings or browser state:** rejected because they widen exposure and couple data access to UI configuration.
* **Plaintext in registry records:** rejected because metadata access would become credential access.
* **One hard-coded provider for every deployment:** deferred; environments and operational requirements are not yet selected.

## Consequences and decision gate

Select the secret provider, encryption/key ownership, service identity, rotation/revocation, backup, access audit, and local-development strategy before connection implementation. Tests must prove tenant isolation, rotation behavior, least privilege, and canary-secret absence from every observable output. Do not invent a default provider.
