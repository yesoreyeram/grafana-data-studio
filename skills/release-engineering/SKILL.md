# Release engineering

Version: 0.1.0
Owner: repository maintainers

## Procedure

1. Inspect exact head SHA, pinned toolchain, lockfiles and required checks.
2. Verify build artifacts, manifest and single Grafana backend executable; distinguish packaging from installation evidence.
3. Record reproducible commands, checksums, dependency scan results and rollback instructions.
4. Require human authorization for production deployment, signing credentials and infrastructure changes.

## Acceptance

Reject missing checks, stale CI, unpinned dependencies and unverified compatibility claims. Never publish, deploy or bypass branch protection as part of this skill.
