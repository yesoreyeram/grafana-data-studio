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

The scaffold pins Go 1.27.4, `grafana-plugin-sdk-go v0.303.1`, Mage v1.17.2, Grafana 13.3.2 for the local Compose host, and declares Grafana 13.2.0 as the app manifest minimum. The frontend pins React 19.3.1, `@grafana/data 13.3.2`, TypeScript 5.9.3, and Vite 8.4.1; pnpm, mise, PostgreSQL, Ajv 8.18.0, and CI actions are pinned in their respective configuration. The pinned app manifest schema is based on Grafana v13.3.2. Unused Grafana UI and `@grafana/create-plugin` dependencies were removed.

The SDK's `build.Build.Linux()` Mage target builds the app from `cmd/grafana-app`; its supported build callback points the target at the repository-root `plugin.json` and freezes build metadata and Go paths for reproducibility. The output is the statically linked `gpx_yesoreyeram-datastudio-app_linux_amd64`, matching the manifest's executable base name. `mise run package` verifies the plugin directory contains exactly one `gpx_*` executable and creates `dist/data-studio-app.tar.gz` with normalized archive metadata.

The official plugin-tools template uses webpack by default (Rspack is optional) and carries a general multi-plugin build configuration. This scaffold keeps its existing minimal Vite build to avoid importing unused generator/configuration surface for one app entrypoint. Its AMD dependency validation requires the generated `exports` binding and Grafana plugin-tools external IDs `@grafana/data` and `react/jsx-runtime`. App CSS selectors are rooted under the app shell, with dark-mode styling scoped to the shell under Grafana's `body.theme-dark` class. Installing on Grafana 13.2.0 (manifest minimum) and 13.3.2 (current Compose host), and exercising authenticated `CallResource` and negative identity cases remain open for #14. Do not claim compatibility until those tests pass. CI runs Go formatting, vet, race tests and golangci-lint; TypeScript strict typecheck, ESLint, Prettier, Vitest; dependency and secret scans; and the package build. Add no dependency without reviewing its support, advisory status, and license.
