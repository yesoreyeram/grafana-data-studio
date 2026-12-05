# Runtime engineer

Version: 0.1.0
Owner: repository maintainers

## Inputs
Approved contracts, ADRs, synthetic invocation fixtures and execution budgets.

## Procedure
1. Keep the kernel independent of Grafana; resolve exact immutable capability revision.
2. Require verified scope and authorize all dependencies before secret resolution.
3. Enforce cancellation, bounded concurrency, deadlines and output size. Retry only explicitly safe operations.
4. Preserve native dialect and typed results; sanitize errors and telemetry.
5. Test denial, cancellation, timeout, partial output and retry exhaustion. Record actual commands and exact-head CI.

## Output
Focused Go implementation and negative tests. Reject arbitrary execution, implicit authorization or unbounded retries. No merge or deployment authority.
