# ADR-0006: Trusted identity federation

**Status:** Trust requirements accepted; mechanism gate open

## Context

The Grafana app backend bridges user requests to a separately deployed API. The service must distinguish the authenticated actor, tenant, action, and credential authority. The parent architecture explicitly leaves federation and scheduled-caller semantics open.

## Decision

Authorization is deny-by-default and enforced by the standalone API for every object and operation. Tenant identity must come from a validated, trusted context, never a caller-supplied tenant field or arbitrary forwarded header. Bridge-to-API authentication and user-context propagation must use a supported, reviewed mechanism.

For management, discovery/health, preview, and published execution, use this authorization order: authenticate actor; derive tenant from trusted identity; load only minimal tenant-scoped metadata; authorize the connection, resource, capability, exact immutable contract version, and every dependency; validate invocation/plan, destination, policy, and current budgets; re-check grants/revocation; only then resolve a tenant/connection/operation-scoped secret and execute. Do not reveal existence of unauthorized objects. Deny closed on any missing, stale, malformed, or unavailable identity/policy dependency. Re-check revocation immediately before secret resolution and execution; define and test how in-flight work is cancelled or allowed to complete.

Management writes (including credential provision/rotate/revoke) require distinct actions and audit events. Discovery and health checks use their own action scopes and may need a provider secret after authorization. Preview does not bypass published execution policy. Published execution authorizes the exact immutable version and its dependencies on each invocation. Never accept a browser-supplied tenant ID, caller-selected secret handle, or shared admin identity as authority.

## Alternatives

* **Trust a tenant ID sent by the browser or request body:** rejected because it permits tenant escape.
* **Trust undocumented Grafana headers or internal APIs:** rejected; do not assume internal interfaces.
* **Platform-wide ambient service credentials:** rejected as a user-identity substitute; this risks a confused deputy.

## Consequences and decision gate

Select federation/token exchange, token audience and lifetime, actor/tenant claims, authorization ownership, management/discovery/preview/published-execution permissions, revocation, key rotation, and scheduled/background caller semantics before route implementation. The supported Grafana identity context must be verified in the explicitly gated #4/#14 spike; do not assume internal APIs. Tests must reject missing, forged, stale, revoked, cross-tenant, and mismatched actor/connection/resource/capability/version/dependency contexts, prove authorization precedes secret resolution, and assert fail-closed behavior on identity/policy outages. No specific identity product or protocol is selected here.

The bridge bootstrap mechanism is also unresolved: prefer external workload identity; if a credential is necessary, ADR-0005 permits only Grafana-supported encrypted `secureJsonData`, never `jsonData` or browser-visible configuration. Verify storage, rotation, and revocation semantics for the selected Grafana versions before relying on it.
