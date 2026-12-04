# Grafana Data Studio

Grafana Data Studio is a Grafana-first, independently deployable connectivity platform. This repository currently contains only a development scaffold: a Go health endpoint, a deterministic mock API, a Grafana app shell, and local infrastructure. It does not yet implement connections, identity federation, persistence, or provider execution.

## Quick start

Prerequisites: [mise](https://mise.jdx.dev/), Docker Engine with Compose v2, and a working Docker image registry connection.

```sh
mise install
mise run setup
mise run dev
```

Open Grafana at <http://localhost:3000> and select **Data Studio** from the navigation. The local Grafana administrator account is for development only; change the initial password when prompted. The Compose stack also exposes:

| Service | URL | Purpose |
| --- | --- | --- |
| Grafana | <http://localhost:3000> | Pinned local app-plugin host |
| Platform | <http://localhost:8080/healthz> | Unauthenticated scaffold health endpoint only |
| Mock API | <http://localhost:8081/api/v1/resources> | Fixed deterministic fixture |
| PostgreSQL | `localhost:5432` | Local PostgreSQL 17 registry-engine placeholder |

Standalone shell preview (not evidence of a Grafana installation or compatibility test):

![Grafana Data Studio development shell](https://github.com/user-attachments/assets/380cb045-eaf7-471f-bb33-2fdd09067661)

Compose binds host ports to loopback. PostgreSQL uses trust authentication only inside this disposable local stack and is not connected to the platform yet; do not reuse this configuration outside local development. The Grafana container allows this unsigned development plugin only. Neither setting is a production configuration.

Stop the stack with `docker compose down`. The development stack has no durable registry or migrations.

## Developer tasks

| Command | Description |
| --- | --- |
| `mise run setup` | Install the locked pnpm dependencies and Go modules |
| `mise run dev` | Build/package the app and start Grafana, platform, mock API, and PostgreSQL |
| `mise run test` | Run Go race tests, Vitest, and TypeScript checks |
| `mise run lint` | Run Go formatting/lint/vet and frontend ESLint/Prettier |
| `mise run security` | Run Go/npm advisory checks and Gitleaks |
| `mise run build` | Build the platform, mock API, and app plugin package directory |
| `mise run package` | Build and create `dist/data-studio-app.tar.gz` |
| `mise run e2e` | Run the local Compose health and deterministic-fixture smoke checks |

See [toolchain and compatibility evidence](docs/toolchain.md), [troubleshooting](docs/troubleshooting.md), and [contributing](CONTRIBUTING.md) for details.

## Security and delivery status

Protected platform routes are intentionally absent. The app backend reports its health but returns `503` for every `CallResource` request until the identity and authorization design gates pass. No credentials, connection registry, or real provider access are included.

The Grafana and SDK pins in this scaffold establish reproducible build/package evidence only. They are **not a claim of Grafana compatibility**: installation, supported identity propagation, and negative identity cases remain open for [issue #14](https://github.com/yesoreyeram/grafana-data-studio/issues/14). See the [architecture baseline](docs/architecture.md) and [ADRs](docs/adr/README.md) for constraints and gates.
