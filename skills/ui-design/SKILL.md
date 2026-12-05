# UI design

Version: 0.1.0
Owner: repository maintainers

## Goal
Deliver Grafana-native, accessible management workflows with fixture-only simulation until trusted identity and API gates pass.

## Inputs
UX guidelines, typed mock API, issue acceptance criteria, supported Grafana UI components, screenshot and test expectations.

## Procedure
1. Implement connect → discover → inspect → preview → publish → consume → execution inspector with explicit states.
2. Use Grafana theme tokens and scoped styles; keyboard navigation, labels, visible focus, responsive layout and light/dark contrast.
3. Keep mock transport isolated and mark simulated outcomes clearly; never imply backend writes or successful authentication.
4. Never display secret readback or persist credential values in browser storage.
5. Add deterministic fixtures, interaction tests, keyboard tests and sanitized screenshots; record commands and results.

## Output
A reviewable PR with no dead controls, permission-aware actions, errors and empty/loading/partial states. Never merge or deploy.

## Reject
Unlabeled fake success, unguarded publish, leaked credentials, inaccessible focus or undocumented backend assumptions.
