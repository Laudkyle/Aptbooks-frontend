import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

test('money formatter never converts accounting values through JavaScript Number', () => {
  const src = read('src/shared/utils/formatMoney.js');
  assert.match(src, /toScaledInteger/);
  assert.match(src, /formatToParts/);
  assert.doesNotMatch(src, /\bNumber\s*\(|parseFloat\s*\(/);
});

test('core financial statements use fixed-point helpers and organization currency metadata', () => {
  const files = [
    'src/features/accounting/statements/pages/BalanceSheet.jsx',
    'src/features/accounting/statements/pages/PnL.jsx',
    'src/features/accounting/balances/pages/TrialBalance.jsx',
    'src/features/accounting/statements/pages/Cashflow.jsx',
    'src/features/accounting/statements/pages/ChangesInEquity.jsx',
  ];
  for (const rel of files) {
    const src = read(rel);
    assert.match(src, /base_currency_code|currencyCode/);
    assert.doesNotMatch(src, /parseFloat\s*\(/, rel);
  }
});

test('AR and AP aging reports preserve money as scaled integers for aggregation', () => {
  for (const rel of ['src/features/reporting/pages/ReportArAging.jsx', 'src/features/reporting/pages/ReportApAging.jsx']) {
    const src = read(rel);
    assert.match(src, /moneyUnits/);
    assert.match(src, /currencyCode/);
    assert.doesNotMatch(src, /parseFloat\s*\(/, rel);
  }
});

test('rule-based classifier is not presented to users as AI classification', () => {
  const page = read('src/features/automation/pages/AIClassificationPage.jsx');
  const nav = read('src/app/navigation/side-nav.manifest.js');
  assert.match(page, /Rules Classification/);
  assert.match(nav, /Rules Classification/);
  assert.doesNotMatch(page, /title="AI Classification"/);
});
