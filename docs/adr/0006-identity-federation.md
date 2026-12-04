# ADR-0006: Trusted identity federation

**Status:** Trust requirements accepted; mechanism gate open

## Context

The Grafana app backend bridges user requests to a separately deployed API. The service must distinguish the authenticated actor, tenant, action, and credential authority. The parent architecture explicitly leaves federation and scheduled-caller semantics open.

## Decision

Authorization is deny-by-default and enforced by the standalone API for every object and operation. Tenant identity must come from a validated, trusted context, never a caller-supplied tenant field or arbitrary forwarded header. Bridge-to-API authentication and user-context propagation must use a supported, reviewed mechanism.

## Alternatives

* **Trust a tenant ID sent by the browser or request body:** rejected because it permits tenant escape.
* **Trust undocumented Grafana headers or internal APIs:** rejected; do not assume internal interfaces.
* **Platform-wide ambient service credentials:** rejected as a user-identity substitute; this risks a confused deputy.

## Consequences and decision gate

Select federation/token exchange, token audience and lifetime, actor/tenant claims, authorization ownership, revocation, key rotation, and scheduled/background caller semantics before route implementation. The spike must verify the supported Grafana identity context at the selected minimum version. Tests must reject missing, forged, stale, cross-tenant, and mismatched actor/connection contexts. No specific identity product or protocol is selected here.
