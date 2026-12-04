# Security policy

This repository is an early scaffold. The platform exposes only a basic health endpoint; protected routes, identity federation, authorization, credential handling, and provider execution are not implemented. Do not deploy this scaffold as a production service.

## Reporting a vulnerability

Please report suspected vulnerabilities through GitHub's private vulnerability reporting for this repository when available. Do not include exploit details, credentials, or customer data in a public issue. If private reporting is unavailable, contact a repository maintainer privately through GitHub before public disclosure.

## Development safeguards

- CI grants only read access to repository contents and does not request repository secrets.
- Local Compose uses loopback-bound ports, development-only unsigned-plugin loading, and PostgreSQL trust authentication. These controls are not suitable for production.
- Protected app `CallResource` routes intentionally return `503` until identity and authorization gates are approved.
- Dependency and secret scans run in `mise run security` and CI.
