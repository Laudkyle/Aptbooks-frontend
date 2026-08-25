import { readEndpointSources, readRouteSources } from './helpers/source-bundles.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { SRC, runArchitectureChecks } from '../quality/architecture-gates.mjs';

const read = (rel) => fs.readFileSync(path.join(SRC, rel), 'utf8');

test('frontend architecture gates pass', () => {
  assert.deepEqual(runArchitectureChecks(), []);
});

test('routing and navigation are decomposed into dedicated policy modules', () => {
  const routes = readRouteSources();
  const routeRoot = read('app/routes/index.jsx');
  const routeModuleDir = path.join(SRC, 'app/routes/modules');
  const routeModuleNames = fs.readdirSync(routeModuleDir).filter((name) => name.endsWith('.routes.jsx'));
  const lazyPages = read('app/routes/lazy-pages.jsx');
  const sideNav = read('shared/components/layout/SideNav.jsx');
  const manifest = read('app/navigation/side-nav.manifest.js');
  assert.ok(routeRoot.split(/\r?\n/).length < 200);
  assert.ok(routeModuleNames.length >= 12);
  for (const name of routeModuleNames) {
    assert.ok(fs.readFileSync(path.join(routeModuleDir, name), 'utf8').split(/\r?\n/).length < 500);
  }
  assert.match(routes, /from "\.\/lazy-pages\.jsx"/);
  assert.match(lazyPages, /export const Login = lazy/);
  assert.ok(sideNav.split(/\r?\n/).length < 150);
  assert.doesNotMatch(sideNav, /PERMISSIONS\./);
  assert.match(manifest, /routeAny|routeAll/);
  // Workspace consolidation intentionally reduced duplicate side-nav destinations.
  assert.ok((manifest.match(/routeKey:/g) || []).length >= 105);
  assert.match(manifest, /label: "Banking"/);
  assert.match(manifest, /label: "Treasury"/);
});

test('runtime logging is centralized and avoids financial payload dumps', () => {
  const clientLogger = read('shared/utils/clientLogger.js');
  assert.match(clientLogger, /free of business payloads/);
  assert.doesNotMatch(read('features/transactions/phase1/OperationalDocCreate.jsx'), /Using idempotency key/);
  assert.doesNotMatch(read('features/transactions/pages/CustomerReceiptList.jsx'), /console\.log/);
});
