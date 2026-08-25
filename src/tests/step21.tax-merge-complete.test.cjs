const { readRouteSources } = require('./helpers/source-bundles.cjs');
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const src = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(src, rel), 'utf8');
const routeSource = () => readRouteSources();

test('TaxAdmin is configuration-only and has no duplicate report/compliance/workflow tabs', () => {
  const source = read('features/accounting/tax/pages/TaxAdmin.jsx');
  for (const value of ['codes', 'registrations', 'rules', 'settings', 'automation']) assert.match(source, new RegExp(`value: "${value}"`));
  for (const duplicate of ['value: "profiles"', 'value: "compliance"', 'value: "reports"', 'value: "ghana"', 'Tax reports', 'Ghana tax workflows', 'Partner profiles']) {
    assert.doesNotMatch(source, new RegExp(duplicate.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
});

test('TaxReports contains only reporting/reconciliation concerns', () => {
  const source = read('features/accounting/tax/pages/TaxReports.jsx');
  for (const tab of ['summary', 'returns', 'transactions', 'reconciliation', 'recoverability']) assert.match(source, new RegExp(`value: '${tab}'`));
  for (const duplicate of ["value: 'einvoicing'", "value: 'jurisdictionReturns'", "value: 'realtimeFilings'", "value: 'countryPacks'"]) {
    assert.doesNotMatch(source, new RegExp(duplicate.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
});

test('Withholding uses the Ghana statutory lifecycle as the single canonical workflow', () => {
  const workspace = read('features/accounting/tax/pages/WithholdingWorkspace.jsx');
  assert.match(workspace, /makeGhanaComplianceApi/);
  assert.match(workspace, /getWithholdingDashboard/);
  assert.match(workspace, /listWithholdingEvents/);
  assert.match(workspace, /One statutory lifecycle/);
  assert.doesNotMatch(workspace, /makeTaxApi/);
  assert.doesNotMatch(workspace, /listWithholdingOpenItems/);
  assert.doesNotMatch(workspace, /accountingTaxWithholdingOpenItemDetail/);

  const api = read('features/accounting/tax/api/ghanaCompliance.api.js');
  assert.match(api, /ghanaWithholdingRemittances\(query\)/);
  assert.doesNotMatch(api, /listGhanaWithholdingRemittances[\s\S]{0,180}tax\.withholdingRemittances/);
});

test('Withholding subsections are direct canonical routes and legacy generic workflow URLs only redirect', () => {
  const routes = read('app/routes/modules/tax.routes.jsx');
  for (const route of [
    'accountingTaxWithholdingEvents',
    'accountingTaxWithholdingCertificates',
    'accountingTaxWithholdingReturns',
    'accountingTaxWithholdingRemittances',
    'accountingTaxWithholdingReconciliation',
  ]) assert.match(routes, new RegExp(`path: ROUTES\\.${route}`));

  assert.match(routes, /accountingTaxWithholdingOpenItemDetail\(\)[\s\S]*Navigate to=\{ROUTES\.accountingTaxWithholdingEvents\}/);
  assert.match(routes, /accountingTaxWithholdingRemittanceNew[\s\S]*Navigate to=\{ROUTES\.accountingTaxWithholdingRemittances\}/);
  assert.match(routes, /accountingTaxWithholdingCertificateNew[\s\S]*Navigate to=\{ROUTES\.accountingTaxWithholdingCertificates\}/);
});

test('Tax child pages no longer render duplicate global navigation bars', () => {
  const shell = read('features/accounting/tax/components/GhanaComplianceShell.jsx');
  const vatNav = read('features/accounting/tax/components/GhanaVatNav.jsx');
  const whtNav = read('features/accounting/tax/components/GhanaWithholdingNav.jsx');
  const evatNav = read('features/accounting/tax/components/GhanaEvatNav.jsx');
  assert.doesNotMatch(shell, /Tax Ledger/);
  assert.doesNotMatch(shell, /Back to Taxes/);
  assert.match(vatNav, /return null/);
  assert.match(whtNav, /return null/);
  assert.match(evatNav, /return null/);
});

test('Reporting module redirects to the one canonical tax reports surface', () => {
  const routes = routeSource();
  assert.match(routes, /path: ROUTES\.reportTax,[\s\S]*Navigate to=\{ROUTES\.accountingTaxReports\}/);
});
