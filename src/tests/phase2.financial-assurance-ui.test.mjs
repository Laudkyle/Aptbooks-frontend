import { readEndpointSources, readRouteSources } from './helpers/source-bundles.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

test('financial assurance endpoints are exposed through the shared API registry', () => {
  const endpoints = readEndpointSources();
  assert.match(endpoints, /integrity:\s*\{/);
  assert.match(endpoints, /run:\s*["']\/core\/accounting\/integrity\/run/);
  assert.match(endpoints, /latest:\s*["']\/core\/accounting\/integrity\/latest/);
  assert.match(endpoints, /runById:/);
  assert.match(endpoints, /effective:.*\/core\/accounting\/policy\/effective/s);
  assert.match(endpoints, /versions:\s*["']\/core\/accounting\/policy\/versions/);
});

test('reconciliation API exposes integrity and accounting-policy operations', () => {
  const api = read('src/features/accounting/reconciliation/api/reconciliation.api.js');
  assert.match(api, /latestIntegrity/);
  assert.match(api, /runIntegrity/);
  assert.match(api, /getEffectiveAccountingPolicy/);
  assert.match(api, /listAccountingPolicyVersions/);
});

test('reconciliation workspace surfaces financial integrity and immutable policy status', () => {
  const page = read('src/features/accounting/reconciliation/pages/Reconciliation.jsx');
  assert.match(page, /Financial Integrity/);
  assert.match(page, /Run integrity checks/);
  assert.match(page, /financial-integrity-latest/);
  assert.match(page, /accounting-policy-effective/);
  assert.match(page, /Accounting policy v\{accountingPolicy\.version\}/);
});
