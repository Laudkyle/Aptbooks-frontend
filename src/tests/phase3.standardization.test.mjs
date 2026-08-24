import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runPhase3MaintainabilityGate } from '../quality/phase3-maintainability-gate.mjs';
import { endpoints } from '../shared/api/endpoints.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(here, '..');
const read = (relative) => fs.readFileSync(path.join(SRC, relative), 'utf8');

test('Phase 3 frontend maintainability gate is clean', () => {
  assert.deepEqual(runPhase3MaintainabilityGate(), []);
});

test('route registry is a bounded composition root', () => {
  const root = read('app/routes/index.jsx');
  const modules = fs.readdirSync(path.join(SRC, 'app/routes/modules')).filter((name) => name.endsWith('.routes.jsx'));
  assert.ok(root.split(/\r?\n/).length < 200);
  assert.ok(modules.length >= 12);
  assert.match(root, /\.\.\.accountingRoutes/);
  assert.match(root, /\.\.\.transactionsRoutes/);
});

test('API endpoints are domain modules behind a stable facade', () => {
  const root = read('shared/api/endpoints.js');
  const modules = fs.readdirSync(path.join(SRC, 'shared/api/endpoints')).filter((name) => name.endsWith('.endpoints.js'));
  assert.ok(root.split(/\r?\n/).length < 80);
  assert.ok(modules.length >= 10);
  assert.match(root, /accounting: accountingEndpoints/);
  assert.match(root, /modules: modulesEndpoints/);
});

test('strict frontend domain and API type contracts are staged', () => {
  const config = JSON.parse(read('tsconfig.phase3.json'));
  assert.match(read('types/domain.d.ts'), /type OrganizationId = Brand/);
  assert.match(read('types/api.d.ts'), /interface ApiResponse/);
  assert.match(read('types/accounting.d.ts'), /interface JournalView/);
  assert.equal(config.compilerOptions.strict, true);
  assert.equal(config.compilerOptions.noEmit, true);
});

test('endpoint facade is executable and preserves the Phase 2 top-level search contract', () => {
  assert.equal(typeof endpoints.search, 'function');
  assert.equal(endpoints.search({ q: 'invoice' }), '/search?q=invoice');
  assert.equal(endpoints.accounting.journals.create, '/core/accounting/journals');
  assert.equal(endpoints.auth.login, '/auth/login');
});

