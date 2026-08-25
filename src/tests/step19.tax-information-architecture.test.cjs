const { readRouteSources } = require('./helpers/source-bundles.cjs');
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

test('Tax workspace has one professional information architecture and no competing global tax navigation', () => {
  const navigation = read('features/accounting/tax/tax.navigation.js');
  for (const label of ['Overview', 'VAT', 'Withholding', 'Corporate tax', 'E-VAT', 'Reports', 'Setup']) {
    assert.match(navigation, new RegExp(`label: '${label.replace('-', '\\-')}'`));
  }
  assert.doesNotMatch(navigation, /label: 'Ghana compliance'/i);
  assert.doesNotMatch(navigation, /label: 'Tax ledger'/i);

  const layout = read('features/accounting/tax/components/TaxWorkspaceLayout.jsx');
  assert.match(layout, /<Outlet \/>/);
  assert.match(layout, /TAX_PRIMARY_NAV/);
  assert.match(layout, /TAX_SECONDARY_NAV/);
  assert.match(layout, /aria-label="Tax workspace"/);
});

test('Tax setup remains a child route rather than a competing module', () => {
  const routes = read('app/constants/routes.js');
  const routeConfig = readRouteSources();
  assert.match(routes, /accountingTax: '\/accounting\/tax'/);
  assert.match(routes, /accountingTaxConfiguration: '\/accounting\/tax\/setup'/);
  assert.match(routeConfig, /path: ROUTES\.accountingTaxConfiguration/);
  assert.match(routeConfig, /<TaxAdmin \/>/);
});

test('Tax overview is a control centre, not another duplicated navigation menu', () => {
  const hub = read('features/accounting/tax/pages/TaxHub.jsx');
  assert.match(hub, /Control centre/);
  assert.match(hub, /Attention required/);
  assert.match(hub, /Upcoming control points/);
  assert.match(hub, /getWorkspace/);
  assert.doesNotMatch(hub, /Ghana compliance/);
  assert.doesNotMatch(hub, /Tax reports & reconciliation/);
  assert.doesNotMatch(hub, /Partner tax profiles/);
});

test('Legacy tax URLs redirect to canonical task-oriented routes', () => {
  const routeConfig = read('app/routes/modules/tax.routes.jsx');
  assert.match(routeConfig, /path: '\/accounting\/tax\/ghana\/ledger'[\s\S]*ROUTES\.accountingTaxReports/);
  assert.match(routeConfig, /path: '\/accounting\/tax\/ghana\/vat'[\s\S]*ROUTES\.accountingTaxVat/);
  assert.match(routeConfig, /path: '\/accounting\/tax\/ghana\/withholding'[\s\S]*ROUTES\.accountingTaxWithholding/);
  assert.match(routeConfig, /path: '\/accounting\/tax\/ghana\/cit'[\s\S]*ROUTES\.accountingTaxCorporate/);
  assert.ok(fs.existsSync(path.join(src, 'features/accounting/tax/pages/TaxReports.jsx')));
  assert.ok(!fs.existsSync(path.join(src, 'features/accounting/tax/pages/ghana/TaxLedger.jsx')));
});

test('TaxAdmin no longer retains duplicate reporting/compliance tabs', () => {
  const admin = read('features/accounting/tax/pages/TaxAdmin.jsx');
  assert.doesNotMatch(admin, /value: "reports"/);
  assert.doesNotMatch(admin, /value: "ghana"/);
  assert.doesNotMatch(admin, /value: "profiles"/);
});
