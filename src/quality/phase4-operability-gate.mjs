import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(here, '..');
const read = (rel) => fs.readFileSync(path.join(SRC, rel), 'utf8');
const exists = (rel) => fs.existsSync(path.join(SRC, rel));

function requireText(errors, file, patterns) {
  if (!exists(file)) { errors.push(`${file}: missing`); return; }
  const source = read(file);
  for (const [label, pattern] of patterns) if (!pattern.test(source)) errors.push(`${file}: missing ${label}`);
}

export function runPhase4OperabilityGate() {
  const errors = [];
  for (const file of [
    'shared/observability/trace.js',
    'shared/observability/AppErrorBoundary.jsx',
    'shared/observability/browserPerformance.js',
    'docs/PHASE4_FRONTEND_OBSERVABILITY.md',
  ]) if (!exists(file)) errors.push(`${file}: missing Phase 4 artifact`);

  requireText(errors, 'shared/api/http.js', [
    ['W3C traceparent creation', /createTraceparent/],
    ['traceparent request header', /headers\.traceparent/],
  ]);
  requireText(errors, 'shared/api/errors.js', [
    ['server trace ID preservation', /x-trace-id/],
    ['trace ID on user-facing error', /wrapped\.traceId/],
  ]);
  requireText(errors, 'app/config/env.js', [
    ['trace sample ratio validation', /VITE_TRACE_SAMPLE_RATIO must be between 0 and 1/],
  ]);
  requireText(errors, 'main.jsx', [
    ['top-level error boundary', /<AppErrorBoundary>/],
  ]);
  requireText(errors, 'shared/utils/clientLogger.js', [
    ['safe metadata allowlist', /SAFE_META_KEYS/],
  ]);

  const logger = read('shared/utils/clientLogger.js');
  for (const forbidden of ['accessToken', 'refreshToken', 'Authorization', 'Idempotency-Key']) {
    if (new RegExp(`SAFE_META_KEYS[^;]*${forbidden}`, 's').test(logger)) errors.push(`clientLogger safe metadata must not allow ${forbidden}`);
  }
  return errors;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const errors = runPhase4OperabilityGate();
  if (errors.length) {
    console.error(`Phase 4 frontend operability gate failed (${errors.length}):`);
    errors.forEach((error) => console.error(` - ${error}`));
    process.exitCode = 1;
  } else {
    console.log('Phase 4 frontend operability gate passed.');
  }
}
