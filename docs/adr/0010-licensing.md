# ADR-0010: Repository and distribution licensing

**Status:** Apache-2.0 repository license; artifact/distribution review open

## Context

This is a public repository and the root `LICENSE` file identifies Apache License 2.0. Dependency and artifact licensing must remain compatible with project distribution.

## Decision

Keep the repository's existing Apache-2.0 license unless the project owner explicitly reviews a change. Before publishing binaries, plugins, or other artifacts, review all direct and transitive dependencies, notices, generated assets, trademarks, and applicable distribution obligations. Do not include proprietary content.

## Alternatives

* **Publish without a license review:** rejected because dependencies and generated assets may impose additional obligations.
* **Assume every dependency is Apache-2.0 compatible based on its name or ecosystem:** rejected; review actual license metadata and obligations.

## Consequences and gates

No artifact distribution decision is made here. Establish a repeatable dependency/license inventory and include notices as required before release. Resolve any incompatible or unclear license before adoption or publication. A licensing review is not legal advice.
