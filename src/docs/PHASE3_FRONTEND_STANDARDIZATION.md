# Phase 3 Frontend Standardization

The frontend now uses bounded route modules under `app/routes/modules` and domain endpoint modules under `shared/api/endpoints`. The original import facades are preserved so feature code does not need a flag-day rewrite.

New route policy belongs in the relevant route module and pages must still be loaded through `lazy-pages.jsx`. New API paths belong in the relevant endpoint module. New cross-feature imports and growth of legacy oversized pages are blocked by the Phase 3 maintainability gate.

Strict type contracts are staged under `types/` with `tsconfig.phase3.json`. Runtime TypeScript conversion should begin only after this source tree is reintegrated with the root package/bundler configuration and CI can execute a real typecheck.
