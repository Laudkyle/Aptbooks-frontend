const { readEndpointSources, readRouteSources } = require('./helpers/source-bundles.cjs');
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const SRC = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(SRC, rel), 'utf8');

test('GRA UI3 uses exact GRA withholding endpoint names', () => {
  const endpoints = readEndpointSources();
  for (const route of [
    '/core/accounting/tax/ghana/withholding/dashboard',
    '/core/accounting/tax/ghana/withholding/reconciliation',
    '/core/accounting/tax/ghana/withholding/rates',
    '/core/accounting/tax/ghana/withholding/threshold-position',
    '/core/accounting/tax/ghana/withholding/preview',
    '/core/accounting/tax/ghana/withholding/events',
    '/core/accounting/tax/ghana/withholding/certificates',
    '/core/accounting/tax/ghana/withholding/certificates/received',
    '/core/accounting/tax/ghana/withholding/returns',
    '/core/accounting/tax/ghana/withholding/remittances',
  ]) assert.ok(endpoints.includes(route), `missing exact endpoint ${route}`);
});

test('GRA UI3 API binds consistently to the statutory withholding contract', () => {
  const api = read('features/accounting/tax/api/ghanaCompliance.api.js');
  for (const method of ['getWithholdingDashboard', 'listWithholdingEvents', 'recordReceivedWithholdingCertificate', 'prepareGhanaWithholdingReturn', 'createGhanaWithholdingRemittance', 'listGhanaWithholdingRemittances']) {
    assert.ok(api.includes(method), method);
  }
  assert.match(api, /listGhanaWithholdingRemittances[\s\S]*ghanaWithholdingRemittances\(query\)/);
});

test('GRA UI3 exposes one persistent withholding workspace with direct subsection routes', () => {
  const routes = read('app/constants/routes.js');
  const routeConfig = readRouteSources();
  assert.ok(routes.includes("accountingTaxWithholding: '/accounting/tax/withholding'"));
  for (const route of ['Events', 'Certificates', 'Returns', 'Remittances', 'Reconciliation']) {
    assert.match(routeConfig, new RegExp(`accountingTaxWithholding${route}`));
  }
  assert.match(read('features/accounting/tax/tax.navigation.js'), /withholding:[\s\S]*Overview[\s\S]*Events[\s\S]*Certificates[\s\S]*Remittances[\s\S]*Returns[\s\S]*Reconciliation/);
});

test('GRA UI3 never asks users to type internal UUID/database relationship IDs', () => {
  const files = [
    'features/accounting/tax/pages/WithholdingWorkspace.jsx',
    'features/accounting/tax/pages/ghana/GhanaWithholdingEvents.jsx',
    'features/accounting/tax/pages/ghana/GhanaWithholdingCertificates.jsx',
    'features/accounting/tax/pages/ghana/GhanaWithholdingReturns.jsx',
    'features/accounting/tax/pages/ghana/GhanaWithholdingReturnDetail.jsx',
    'features/accounting/tax/pages/ghana/GhanaWithholdingRemittances.jsx',
    'features/accounting/tax/pages/ghana/GhanaWithholdingReconciliation.jsx',
  ];
  const source = files.map(read).join('\n');
  assert.equal(/label=["'`][^"'`]*(UUID|\bID\b|Database ID|Partner ID|Tax Code ID|Account ID)/i.test(source), false);
  assert.equal(/placeholder=["'`][^"'`]*(UUID|\bID\b)/i.test(source), false);
  assert.ok(source.includes('label="Partner"'));
  assert.ok(source.includes('label="Withholding tax code"'));
  assert.ok(source.includes('AccountSelect'));
});

test('vendor payment uses Ghana withholding profile and threshold endpoints without typed IDs', () => {
  const source = read('features/transactions/pages/VendorPaymentCreate.jsx');
  assert.ok(source.includes('getWithholdingThresholdPosition'));
  assert.ok(source.includes('previewWithholding'));
  assert.ok(source.includes('Ghana Withholding Check'));
  assert.doesNotMatch(source, /<Input[^>]+label=["'][^"']*(Partner ID|Tax Code ID|Account ID)/i);
});
