import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('Banking and Treasury use persistent workspaces with one canonical navigation layer', () => {
  const routes = read('app/routes/modules/banking.routes.jsx');
  const bankingNav = read('features/banking/banking.navigation.js');
  const treasuryNav = read('features/banking/treasury.navigation.js');
  assert.match(routes, /BankingWorkspaceLayout/);
  assert.match(routes, /TreasuryWorkspaceLayout/);
  assert.match(routes, /Navigate/);
  for (const label of ['Overview', 'Bank accounts', 'Statements', 'Reconciliation', 'Cashbook', 'Matching controls']) assert.match(bankingNav, new RegExp(label));
  for (const label of ['Overview', 'Payments', 'Transfers', 'Approvals', 'Cheques', 'Cash forecast', 'Controls']) assert.match(treasuryNav, new RegExp(label));
});

test('bank-account selectors provide permission-aware in-context creation and nested GL quick-create', () => {
  const select = read('shared/components/forms/BankAccountSelect.jsx');
  assert.match(select, /＋ Create new bank account…/);
  assert.match(select, /canCreate/);
  assert.match(select, /Create.*select|select.*created/is);
  assert.match(select, /<AccountSelect/);
  assert.match(select, /label="Linked GL account"/);
});

test('statement detail consumes backend control totals instead of recomputing reconciliation money in the browser', () => {
  const detail = read('features/banking/pages/BankStatementDetailPage.jsx');
  assert.match(detail, /statementControl\?\.line_total/);
  assert.match(detail, /api\.getStatement\(statementId\)/);
  assert.doesNotMatch(detail, /lines\.reduce\([^)]*parseFloat/);
});

test('treasury dashboards expose currency-separated liquidity rather than a fake mixed-currency total', () => {
  const candidates = ['features/banking/pages/TreasuryDashboardPage.jsx','features/banking/pages/TreasuryOverview.jsx'];
  const src = candidates.map(read).join('\n');
  assert.match(src, /liquidityByCurrency|summaryByCurrency/);
  assert.doesNotMatch(src, /reduce\([^\n]*balance[^\n]*\+[^\n]*Number\(/);
});
