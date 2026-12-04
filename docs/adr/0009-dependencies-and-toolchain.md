# ADR-0009: Dependencies and toolchain

**Status:** Principles accepted; scaffold build pins selected; compatibility and distribution gates open

## Context

The parent epic specifies Go latest stable compatible with the selected Grafana SDK, strict TypeScript/React, Grafana UI, JSON Schema/OpenAPI, PostgreSQL, OpenTelemetry/slog, mise, pnpm, Docker Compose, and GitHub Actions. The repository now has a minimal Go platform and Grafana app scaffold, strict TypeScript shell, Compose development stack, and CI. The versions below are reproducible build pins for that scaffold; they do not prove Grafana install or identity compatibility.

## Decision

Prefer the standard library and simple explicit dependencies. Keep Grafana-specific dependencies at plugin boundaries. Pin selected versions and CI actions by immutable SHA; retain lockfiles and verify dependency advisories and licenses. Do not introduce optional AI dependencies into deterministic runtime execution.

## Alternatives

* **Unpinned “latest” dependencies:** rejected because builds and security review would not be reproducible.
* **Large framework or speculative abstraction set:** rejected until a demonstrated requirement justifies it.
* **Grafana SDK throughout the standalone kernel:** rejected because it would couple the kernel to Grafana.

## Consequences and gates

The scaffold pins Go 1.27.4, `grafana-plugin-sdk-go v0.303.1`, Grafana 13.3.2 for the local Compose host, and declares Grafana 13.2.0 as the app manifest minimum. The frontend pins React 19.3.1, `@grafana/data 13.3.2`, TypeScript 5.9.3, Vite 8.4.1, and `@grafana/create-plugin 10.1.0`; pnpm, mise, PostgreSQL, and CI actions are pinned in their respective configuration. The project keeps a minimal Vite build and a single SDK-backed app executable rather than introducing a generated plugin framework.

The Go app package builds as the statically linked `gpx_yesoreyeram-data-studio-app_linux_amd64`, matching the manifest's executable base name. `mise run package` verifies the plugin directory contains exactly one `gpx_*` executable and creates `dist/data-studio-app.tar.gz` with normalized archive metadata. These are build/package pins and an artifact-layout check only. Installing on Grafana 13.2.0 (manifest minimum) and 13.3.2 (current Compose host), validating the supported plugin loader, and exercising authenticated `CallResource` and negative identity cases remain open for #14. Do not claim compatibility until those tests pass. CI runs Go formatting, vet, race tests and golangci-lint; TypeScript strict typecheck, ESLint, Prettier, Vitest; dependency and secret scans; and the package build. Add no dependency without reviewing its support, advisory status, and license.
