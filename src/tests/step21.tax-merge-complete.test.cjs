const { readEndpointSources, readRouteSources } = require('./helpers/source-bundles.cjs');
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const src = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(src, rel), 'utf8');

const routeSource = () => readRouteSources();

test('TaxAdmin is configuration-only and has no duplicate report/compliance/workflow tabs', () => {
  const source = read('features/accounting/tax/pages/TaxAdmin.jsx');
  assert.match(source, /value: "codes"/);
  assert.match(source, /value: "registrations"/);
  assert.match(source, /value: "rules"/);
  assert.match(source, /value: "settings"/);
  assert.match(source, /value: "automation"/);
  for (const duplicate of ['value: "profiles"', 'value: "compliance"', 'value: "reports"', 'value: "ghana"', 'Tax reports', 'Ghana tax workflows', 'Partner profiles']) {
    assert.doesNotMatch(source, new RegExp(duplicate.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
});

test('TaxReports contains only reporting/reconciliation concerns', () => {
  const source = read('features/accounting/tax/pages/TaxReports.jsx');
  for (const tab of ['summary', 'returns', 'transactions', 'reconciliation', 'recoverability']) {
    assert.match(source, new RegExp(`value: '${tab}'`));
  }
  for (const duplicate of ['value: \'einvoicing\'', 'value: \'jurisdictionReturns\'', 'value: \'realtimeFilings\'', 'value: \'countryPacks\'', 'api.tax.einvoicing', 'api.tax.jurisdictionReturns', 'api.tax.realtimeFilings', 'api.tax.countryPackReadiness']) {
    assert.doesNotMatch(source, new RegExp(duplicate.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
});

test('Withholding has one canonical workspace with all operational sub-workflows', () => {
  const workspace = read('features/accounting/tax/pages/WithholdingWorkspace.jsx');
  for (const view of ['events', 'certificates', 'returns', 'remittances', 'reconciliation']) {
    assert.match(workspace, new RegExp(`view === '${view}'`));
  }
  const nav = read('features/accounting/tax/components/GhanaWithholdingNav.jsx');
  for (const view of ['events', 'certificates', 'returns', 'remittances', 'reconciliation']) {
    assert.match(nav, new RegExp(`\\?view=${view}`));
  }
});

test('Legacy withholding list URLs redirect into the canonical workspace instead of rendering duplicate pages', () => {
  const routes = routeSource();
  for (const [route, view] of [
    ['accountingTaxGhanaWithholdingEvents', 'events'],
    ['accountingTaxGhanaWithholdingCertificates', 'certificates'],
    ['accountingTaxGhanaWithholdingReturns', 'returns'],
    ['accountingTaxGhanaWithholdingRemittances', 'remittances'],
    ['accountingTaxGhanaWithholdingReconciliation', 'reconciliation'],
  ]) {
    assert.ok(routes.includes(`path: ROUTES.${route}`));
    assert.ok(routes.includes(`?view=${view}`));
  }
  assert.doesNotMatch(routes, /<GhanaWithholdingEvents\s*\/>/);
  assert.doesNotMatch(routes, /<GhanaWithholdingCertificates\s*\/>/);
  assert.doesNotMatch(routes, /<GhanaWithholdingReturns\s*\/>/);
  assert.doesNotMatch(routes, /<GhanaWithholdingRemittances\s*\/>/);
  assert.doesNotMatch(routes, /<GhanaWithholdingReconciliation\s*\/>/);
});

test('Ghana compliance shell no longer exposes a duplicate Tax Ledger entry', () => {
  const shell = read('features/accounting/tax/components/GhanaComplianceShell.jsx');
  assert.doesNotMatch(shell, /Tax Ledger/);
  assert.match(shell, /ROUTES\.accountingTaxWithholding/);
});

test('No reporting-module tax page is registered as a competing tax report surface', () => {
  const routes = routeSource();
  assert.match(routes, /path: ROUTES\.reportTax,[\s\S]*?Navigate to=\{`\$\{ROUTES\.accountingTax\}\?view=reports`/);
  assert.doesNotMatch(routes, /<TaxReports\s*\/>/);
});
