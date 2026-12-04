# Architecture decision records

These records capture architecture decisions approved in [epic #2](https://github.com/yesoreyeram/grafana-data-studio/issues/2). “Accepted direction” does not authorize implementation without the listed security and compatibility gates. Approved choices and implementation/verification status are tracked separately.

| ADR | Topic | Status |
| --- | --- | --- |
| [0001](0001-standalone-runtime.md) | Standalone Go runtime | Accepted direction |
| [0002](0002-grafana-app-bridge.md) | Grafana app bridge and optional data source | Accepted direction; executable verification transferred to #4/#14 |
| [0003](0003-resources-and-capabilities.md) | Resources and capabilities | Accepted direction |
| [0004](0004-resource-registry.md) | Dedicated resource registry | Accepted: PostgreSQL local Compose and production; implementation gates remain |
| [0005](0005-secret-storage.md) | Independent secret storage | Direction accepted; provider gate open |
| [0006](0006-identity-federation.md) | Identity federation | Trust requirements accepted; mechanism gate open |
| [0007](0007-versioned-contracts.md) | Versioned contracts | Direction accepted; exact evolution rules open |
| [0008](0008-read-only-policy.md) | Read-only initial policy | Accepted direction |
| [0009](0009-dependencies-and-toolchain.md) | Dependencies and toolchain | Scaffold pins selected; Grafana compatibility and release gates open |
| [0010](0010-licensing.md) | Licensing | Apache-2.0 repository license; distribution review open |

## Status vocabulary

* **Accepted direction:** approved architecture constraint; a concrete implementation may still need a separate design or security review.
* **Gate open:** implementation must not assume a choice. Resolve and record it before the dependent work.
