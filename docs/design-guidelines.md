# Data Studio design guidelines

Status: initial #6 design baseline; interactive workflow and accessibility verification pending.

## Navigation and workflow
Connections → Resources → Capability draft → Preview → Publish → Consume → Execution inspector. Keep management and execution permissions distinct. Resource identity and capability identity must never be conflated. Use progressive discovery and explicit pagination, freshness and partial-result indicators.

## Visual system
Prefer Grafana theme tokens and supported components. Scope styles to the app root; never override host typography or global selectors. Use a 4px spacing base (4, 8, 12, 16, 24, 32). Use semantic headings, restrained borders and consistent focus indicators. Avoid fixed-width layouts; stack inspector panels on narrow screens. Tables may scroll horizontally within their own region.

## Interaction states
Every async surface needs loading, empty, error, partial and success states. Preserve input on recoverable errors. Display actionable sanitized errors and correlation IDs where available. Disable unavailable operations with an explanation. Fixture mode must be persistently labelled; no mock operation may imply real publication or execution.

## Credential UX
Write-only transient inputs, no local storage, no readback, no secrets in screenshots. Clear input after submission. Distinguish provision, rotate and revoke permissions. Until security gates pass, use synthetic non-secret fixtures only.

## Accessibility
Target WCAG 2.2 AA: keyboard operation, visible focus, accessible names, semantic tables, live status announcements, no colour-only signals, 4.5:1 normal text contrast. Verify both themes and narrow viewport at 320 CSS px. Record automated and manual checks; do not claim conformance without evidence.

## Fixture workflow acceptance
Use typed fixture transport separate from real API transport. Connect a fictional provider, discover paginated resources, inspect schema, edit capability parameters, preview deterministic rows, simulate publication with explicit fixture label, inspect simulated invocation. Verify navigation, error recovery and permission-denied states. Capture light/dark screenshots and run E2E before closing #6.
