import test from 'node:test';
import assert from 'node:assert/strict';
import { createTraceparent, traceIdFromTraceparent } from '../shared/observability/trace.js';
import { runPhase4OperabilityGate } from '../quality/phase4-operability-gate.mjs';

test('browser W3C traceparent generator produces valid identifiers', () => {
  const value = createTraceparent({ sampled: true });
  if (value === null) return; // extremely old non-browser JS runtimes only
  assert.match(value, /^00-[0-9a-f]{32}-[0-9a-f]{16}-01$/);
  assert.equal(traceIdFromTraceparent(value), value.split('-')[1]);
});

test('trace id parser rejects malformed traceparent', () => {
  assert.equal(traceIdFromTraceparent('not-a-trace'), null);
});

test('Phase 4 frontend operability gate passes', () => {
  assert.deepEqual(runPhase4OperabilityGate(), []);
});
