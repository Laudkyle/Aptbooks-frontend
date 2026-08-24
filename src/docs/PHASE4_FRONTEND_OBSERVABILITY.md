# Phase 4 Frontend Observability

The AptBooks browser runtime remains JavaScript/JSX. Phase 4 adds W3C trace-context propagation, support correlation and render-crash containment without adding a new runtime dependency.

Every Axios request receives a `traceparent` header unless one is already present. Sampling is controlled by `VITE_TRACE_SAMPLE_RATIO` (default 0.1 in production, 1 outside production). Authentication/network retries preserve the request configuration and therefore its trace context. The backend returns `x-trace-id`, which is copied onto normalized/user-facing errors so support can correlate a user report with structured server logs.

`AppErrorBoundary` catches unexpected React render failures and presents a safe reload action. The boundary never displays exception stacks or business data to the user. Browser logging only accepts a small allowlist of diagnostic metadata. Financial payloads, credentials, authorization headers and idempotency keys are intentionally excluded.

Browser performance diagnostics use the built-in Performance API and remain development diagnostics in this source-only release. Production service SLOs are measured at the API/monitoring layer rather than trusting client-side telemetry that may be blocked or sampled inconsistently.
