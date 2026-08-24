# Phase 1 Frontend Hardening

- Access tokens are memory-only and are never written to `localStorage` or `sessionStorage`.
- Refresh tokens are not represented in frontend state. The long-lived refresh credential is an HttpOnly cookie owned by the API.
- Production builds require cookie-refresh mode.
- Initial page load restores a short-lived access token through `/auth/refresh` before protected/guest route guards redirect.
- Axios sends credentials only through the configured cookie mode, while bearer access tokens are attached from memory.
- Organization switching only replaces the in-memory access token.
- `quality/phase1-security-gate.js` fails CI if browser token persistence or the required cookie/session restoration controls regress.

The full repository should run this gate together with lint, build, unit/integration tests, dependency auditing, SAST and secret scanning. Those package-level checks cannot be executed from the source-only archive because it does not contain `package.json` or a lockfile.
