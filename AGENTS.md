# Repository guidance

- Keep the platform Grafana-independent; Grafana-specific code belongs at the app-plugin boundary.
- Use the exact tool versions in `mise.toml` and the committed pnpm lockfile. Run setup and checks through `mise run`.
- Keep protected routes disabled until the tenant, identity, and authorization gates in the architecture and ADRs pass.
- Do not add credentials, provider execution, persistence, or a second backend executable to the app plugin as part of scaffold work.
- Keep Compose ports loopback-bound and its PostgreSQL trust authentication strictly local-development-only.
- Update `docs/toolchain.md` and the relevant ADR when changing compatibility pins or package layout.
