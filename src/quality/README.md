# Frontend architecture invariants

The executable gate in `architecture-gates.mjs` keeps routing, navigation, permissions, financial UI semantics, and runtime logging from drifting apart.

The SideNav is a renderer only; navigation policy lives in the declarative manifest and its route permission requirements must mirror the central route registry. Lazy page imports remain outside the route registry. Raw `console.*` is restricted to the environment bootstrap and the sanitized client logger, and the largest legacy pages have no-growth budgets until they are decomposed.

The GitHub Actions workflow runs the gate plus the dependency-free frontend contract suite on every push and pull request.

Phase 3 adds `phase3-maintainability-gate.mjs` and a debt baseline. The route and endpoint registries are now composition roots backed by bounded modules, oversized legacy files cannot grow, new cross-feature imports are rejected, and strict type-contract foundations are required.
