# ADR-0009: Dependencies and toolchain

**Status:** Principles accepted; versions open

## Context

The parent epic specifies Go latest stable compatible with the selected Grafana SDK, strict TypeScript/React, Grafana UI, JSON Schema/OpenAPI, PostgreSQL, OpenTelemetry/slog, mise, pnpm, Docker Compose, and GitHub Actions. This repository currently has no manifests, source, or CI.

## Decision

Prefer the standard library and simple explicit dependencies. Keep Grafana-specific dependencies at plugin boundaries. Pin selected versions and CI actions by immutable SHA; retain lockfiles and verify dependency advisories and licenses. Do not introduce optional AI dependencies into deterministic runtime execution.

## Alternatives

* **Unpinned “latest” dependencies:** rejected because builds and security review would not be reproducible.
* **Large framework or speculative abstraction set:** rejected until a demonstrated requirement justifies it.
* **Grafana SDK throughout the standalone kernel:** rejected because it would couple the kernel to Grafana.

## Consequences and gates

The plugin-tools generator test references `grafana-plugin-sdk-go v0.285.0`, but this is an observed candidate, not an approved pin or a proven Grafana compatibility matrix. Select and test Go, TypeScript, Grafana, SDK, plugin-tools, and action versions together in the owner-approved #4 build/package/version gate; #14 verifies installation and authenticated `CallResource` behavior. Neither gate has passed, so do not claim compatibility. Run formatting, lint, typecheck/build, tests, race/fuzz checks where applicable, vulnerability and secret scans before implementation is complete. Add no dependency without reviewing its support and license.
