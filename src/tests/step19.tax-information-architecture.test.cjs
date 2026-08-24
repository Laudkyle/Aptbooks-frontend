const { readEndpointSources, readRouteSources } = require('./helpers/source-bundles.cjs');
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const src = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(src, rel), 'utf8');

test('Taxes is a single top-level navigation workspace', () => {
  const nav = read('app/navigation/side-nav.manifest.js');
  const accounting = nav.slice(nav.indexOf('{ label: "ACCOUNTING"'));
  assert.match(accounting, /label: "Taxes"/);
  const reporting = nav.slice(nav.indexOf('{ label: "REPORTING"'));
  assert.doesNotMatch(reporting, /label: "Tax Reports"/);
  assert.doesNotMatch(accounting, /label: "Ghana Compliance"/);
  assert.doesNotMatch(accounting, /label: "Tax Configuration"/);
  assert.doesNotMatch(accounting, /label: "Withholding"/);
});

test('Tax configuration remains a child route rather than a competing module', () => {
  const routes = read('app/constants/routes.js');
  const routeConfig = readRouteSources();
  assert.match(routes, /accountingTax: '\/accounting\/tax'/);
  assert.match(routes, /accountingTaxConfiguration: '\/accounting\/tax\/configuration'/);
  assert.match(routeConfig, /path: ROUTES\.accountingTaxConfiguration/);
  assert.match(routeConfig, /<TaxAdmin \/>/);
});

test('Tax hub is the canonical workspace and owns the unified report surface', () => {
  const hub = read('features/accounting/tax/pages/TaxHub.jsx');
  for (const label of ['Tax reports & reconciliation', 'Tax configuration', 'VAT & returns', 'Withholding', 'GRA / E-VAT', 'Ghana compliance', 'Partner tax profiles']) {
    assert.ok(hub.includes(label), label);
  }
  assert.match(hub, /TaxReports/);
  assert.match(hub, /view=reports/);
  assert.match(hub, /ROUTES\.accountingTaxConfiguration/);
  assert.match(hub, /ROUTES\.accountingTaxGhana/);
  assert.match(hub, /ROUTES\.accountingTaxWithholding/);
  assert.doesNotMatch(hub, /ROUTES\.complianceIAS12/);
  assert.match(hub, /IAS 12 remains in the IFRS Compliance workspace/);
});

test('Ghana compliance pages have an explicit return path to the Taxes workspace', () => {
  const shell = read('features/accounting/tax/components/GhanaComplianceShell.jsx');
  assert.match(shell, /Link to=\{ROUTES\.accountingTax\}/);
});


test('Legacy tax report and ledger URLs redirect to the unified Taxes reporting workspace', () => {
  const routes = readRouteSources();
  assert.match(routes, /path: ROUTES\.reportTax,\s*element: <Navigate to=\{`\$\{ROUTES\.accountingTax\}\?view=reports`\} replace \/>/);
  assert.match(routes, /path: ROUTES\.accountingTaxGhanaLedger,\s*element: <Navigate to=\{`\$\{ROUTES\.accountingTax\}\?view=reports`\} replace \/>/);
  assert.match(routes, /path: ROUTES\.accountingTaxGhanaWithholding,\s*element: <Navigate to=\{ROUTES\.accountingTaxWithholding\} replace \/>/);
  assert.doesNotMatch(read('features/accounting/tax/pages/TaxHub.jsx'), /features\/reporting\/pages\/ReportTax/);
  assert.ok(fs.existsSync(path.join(src, 'features/accounting/tax/pages/TaxReports.jsx')));
  assert.ok(!fs.existsSync(path.join(src, 'features/accounting/tax/pages/ghana/TaxLedger.jsx')));
  assert.ok(!fs.existsSync(path.join(src, 'features/accounting/tax/pages/ghana/GhanaWithholdingOverview.jsx')));
});


test('TaxAdmin no longer retains duplicate reporting/compliance tabs', () => {
  const admin = read('features/accounting/tax/pages/TaxAdmin.jsx');
  assert.doesNotMatch(admin, /value: "reports"/);
  assert.doesNotMatch(admin, /value: "ghana"/);
  assert.doesNotMatch(admin, /value: "profiles"/);
});
