# Toolchain and build evidence

## Pinned scaffold matrix

| Component | Pin | Scope and evidence |
| --- | --- | --- |
| Go | 1.27.4 | `mise.toml`; module directive and SDK compile |
| Grafana plugin SDK | `grafana-plugin-sdk-go v0.303.1` | `go.mod`; one app backend executable |
| Mage | 1.17.2 | `go.mod`/`go.sum`; SDK `build.Build.Linux()` target |
| Grafana minimum | 13.2.0 | App manifest `grafanaDependency`; declared candidate only |
| Grafana current build host | 13.3.2 | Compose image and `@grafana/data` pin |
| React / Grafana frontend | React 19.3.1, `@grafana/data 13.3.2` | Plugin API and app shell |
| TypeScript / Vite | 5.9.3 / 8.4.1 | Strict typecheck and app module build |
| Plugin metadata schema | Grafana 13.3.2 | `schemas/grafana-plugin.schema.13.3.2.json`; Ajv validation |
| Node / pnpm / mise | 24.22.1 / 10.34.9 / 2026.3.10 in CI | `mise.toml`, `packageManager`, workflow |
| Go lint / vulnerability / secret scanners | golangci-lint 2.15.0 / govulncheck 1.10.0 / Gitleaks 8.30.1 | Exact `go run module@version` pins in `mise.toml` tasks |
| PostgreSQL | 17.6 | Local Compose service; no platform persistence yet |
| Package target | Linux amd64 | CI artifact and Compose Grafana architecture |
| Container images | Version tags and immutable SHA-256 digests | `compose.yaml` and `Dockerfile` |
| npm dependency pins | Ajv 8.18.0; i18next 26.7.2; moment 2.31.0 | Schema validation and `package.json` overrides; `pnpm audit` reports no advisories |

These are reproducible scaffold/build pins, **not a supported Grafana compatibility matrix**. The manifest declares a minimum and Compose uses a current build host, but no install or authenticated `CallResource` compatibility test has passed. Issue [#14](https://github.com/yesoreyeram/grafana-data-studio/issues/14) owns installation, identity propagation, and missing/expired/forged/cross-tenant identity verification. Do not describe the app as compatible until that gate passes.

## Reproducible package

From a clean checkout:

```sh
mise install
mise run setup
mise run package
tar -tzf dist/data-studio-app.tar.gz
```

The archive contains `plugin.json`, `module.js`, `img/logo.svg`, and exactly one statically linked backend executable: `gpx_yesoreyeram-datastudio-app_linux_amd64`. The manifest's `executable` field is the suffix-free base name. The SDK Mage target supplies the backend cross-compilation settings. Archive ordering, timestamps, ownership, file modes, and gzip metadata are normalized for byte-reproducible output. The AMD wrapper is validated against its Grafana plugin-tools external module IDs: `@grafana/data` and `react/jsx-runtime`, plus the generated `exports` binding. App styles are included in the JavaScript bundle and scoped under `.data-studio-app`; dark mode follows Grafana's `body.theme-dark` class. The package does not nest a platform daemon or data source backend. The platform is an independent Compose service.

Two local clean package builds produced the same SHA-256: `37e6c98a297510f324168c113cc2aaf425000ac6eac9a22ba58e26cf3c4a4ac7`. The archive listing and `file` inspection confirmed the manifest, module, logo, and one statically linked Linux/amd64 executable. This local result does not replace the exact-head CI artifact or #14 install/identity evidence.

CI runs the same `mise run package` task and uploads the archive as `grafana-data-studio-app`. The build commands and test status in the CI run are evidence of compilation and artifact layout only; Grafana install and identity evidence remain with #14.

## Local service boundaries

Compose starts Grafana, the health-only platform, a deterministic mock API, and PostgreSQL. Local provisioning enables the app for the default Grafana organization. The platform does not yet connect to PostgreSQL, and the mock API is fixture-only. PostgreSQL uses local trust authentication and has no published host port; other published service ports bind to loopback. The app allows no protected platform operations; the backend returns `503` for every `CallResource` request.

No migration, registry, production credential, identity bridge, or real provider is included. Rollback is `docker compose down`; there is no persisted scaffold state to migrate.
