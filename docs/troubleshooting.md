# Troubleshooting

## `mise` reports a missing or mismatched tool

Run `mise install` from the repository root, then `mise run setup`. Check that the selected versions match `mise.toml`; do not install a floating `latest` version to bypass the pin.

## Docker Compose cannot start

Check that Docker Engine is running and Compose v2 is available (`docker compose version`). The default ports `3000`, `5432`, `8080`, and `8081` must be available on loopback. If a port is occupied, stop the conflicting service before starting the stack.

## Grafana does not show the Data Studio app

Run `mise run package` before starting Grafana. Confirm the plugin directory contains `plugin.json`, `module.js`, the logo, and one Linux/amd64 executable. The local provisioning file enables the app in the default organization; restart Compose after changing it. Unsigned plugin loading is enabled only in this local Compose configuration. Check Grafana logs with `docker compose logs grafana`; do not disable signature checks in another environment.

## Health checks fail

Inspect service logs with `docker compose logs platform mock-api postgres grafana`. The platform health endpoint is only `GET /healthz`; other platform routes intentionally do not exist. The mock fixture is served from `GET /api/v1/resources`.

## Reset the local stack

Stop containers with `docker compose down --volumes --remove-orphans`. The scaffold does not persist registry data, and PostgreSQL is reachable only from the Compose network. Avoid adding a database volume or non-local credentials to the development Compose file without the PostgreSQL and security design reviews.
