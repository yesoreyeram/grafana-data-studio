# Contributing

## Setup

Install mise and Docker Compose v2, then follow the [README quick start](README.md#quick-start):

```sh
mise install
mise run setup
```

## Validate changes

Run the relevant checks before opening a pull request:

```sh
mise run lint
mise run test
mise run security
mise run build
mise run e2e
```

`mise run e2e` starts a disposable local Compose stack, checks health and mock determinism, then stops the stack. Do not use the development PostgreSQL trust-auth configuration outside Compose.

## Pull requests

Keep changes focused and link the issue. Describe the behavior, security impact, limitations, and exact tests/build commands. Attach sanitized screenshots for UI changes and avoid screenshots containing credentials, private URLs, customer data, or other sensitive information. Do not claim Grafana compatibility, tenant isolation, or production readiness without passing the corresponding gates. See the [pull request template](.github/pull_request_template.md).
