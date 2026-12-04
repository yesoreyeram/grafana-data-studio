# ADR-0002: Grafana app bridge and optional data source

**Status:** Accepted direction

## Context

Grafana provides the management interface, but the platform runtime must remain independent. Grafana plugin packages may have their own backend executable; the platform service is a separate deployment.

## Decision

Use the app plugin for management and preview. Its backend is a thin trusted identity bridge and adapter to the standalone API using supported app resource calls. Keep the optional data source compatibility adapter separately packaged and outside the kernel. Do not place the registry or bulk credentials in app settings, bundle the standalone daemon as a nested plugin backend, or access Grafana's internal database.

## Alternatives

* **Browser-to-platform direct access:** rejected because it exposes a broader network/authentication surface and cannot safely hold provider credentials.
* **App backend as the platform runtime:** rejected because it couples the service lifecycle and all clients to Grafana.
* **One package with nested app and data source backends:** rejected; use one backend executable per plugin package.

## Consequences and gates

The bridge is security-sensitive and must not be a policy bypass. The owner approved transferring the executable compatibility spike to #4 (build/package/version evidence) and #14 (installation, authenticated `CallResource` to the independent API, and negative identity tests). No spike has passed and Grafana compatibility remains unverified. The minimum Grafana version and exact package build remain open until both issue gates pass.
