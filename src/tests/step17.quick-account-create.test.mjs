import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

test('AccountSelect exposes a permission-aware minimal quick-create modal and selects the created GL account', () => {
  const src = read('src/shared/components/forms/AccountSelect.jsx');
  assert.match(src, /accountingCoaManage/);
  assert.match(src, /＋ Create new account…/);
  assert.match(src, /title="Create account"/);
  assert.match(src, /label="Account code"/);
  assert.match(src, /label="Account type"/);
  assert.match(src, /label="Account name"/);
  assert.match(src, /coaApi\.create/);
  assert.match(src, /isPostable: true/);
  assert.match(src, /status: 'active'/);
  assert.match(src, /created and selected/);
  assert.match(src, /invalidateQueries\(\{ queryKey: \['coa\.accounts\.unified'\]/);
});

test('BankAccountSelect quick-creates a bank account with a linked GL account and auto-selects it', () => {
  const src = read('src/shared/components/forms/BankAccountSelect.jsx');
  assert.match(src, /bankingAccountsManage/);
  assert.match(src, /＋ Create new bank account…/);
  assert.match(src, /title="Create bank account"/);
  assert.match(src, /label="Bank account code"/);
  assert.match(src, /label="Currency"/);
  assert.match(src, /label="Bank account name"/);
  assert.match(src, /label="Linked GL account"/);
  assert.match(src, /bankingApi\.createAccount/);
  assert.match(src, /created and selected/);
});

test('high-use data-entry account fields route through quick-create selectors', () => {
  const operational = read('src/features/transactions/phase1/OperationalDocCreate.jsx');
  const payments = read('src/features/business/pages/PaymentConfig.jsx');
  const receipt = read('src/features/transactions/pages/CustomerReceiptCreate.jsx');
  const banking = read('src/features/banking/pages/BankAccountsPage.jsx');
  const allocations = read('src/features/reporting/pages/Allocations.jsx');
  const budget = read('src/features/reporting/pages/BudgetDetail.jsx');
  const forecast = read('src/features/reporting/pages/ForecastDetail.jsx');

  assert.match(operational, /<AccountSelect[\s\S]*form\.cashAccountId/);
  assert.match(operational, /<AccountSelect[\s\S]*form\.primaryAccountId/);
  assert.match(payments, /Default Posting Account[\s\S]*<AccountSelect/);
  assert.match(receipt, /Cash Account[\s\S]*<AccountSelect/);
  assert.match(banking, /label="GL Account"[\s\S]*filters=\{\{ accountTypeCodes: \['ASSET'\] \}\}/);
  assert.match(allocations, /<AccountSelect[\s\S]*label="Target Account"/);
  assert.match(budget, /<AccountSelect[\s\S]*label="Account"/);
  assert.match(forecast, /<AccountSelect[\s\S]*label="Account"/);
});

test('banking data-entry selectors use BankAccountSelect while filters can suppress creation', () => {
  const statements = read('src/features/banking/pages/BankStatementsPage.jsx');
  const transfers = read('src/features/banking/pages/BankTransfersPage.jsx');
  const cheques = read('src/features/banking/pages/ChequesPage.jsx');
  const paymentRuns = read('src/features/banking/pages/PaymentRunsPage.jsx');
  const recs = read('src/features/banking/pages/ReconciliationsPage.jsx');
  const cashbook = read('src/features/banking/pages/CashbookPage.jsx');

  assert.match(statements, /<BankAccountSelect[\s\S]*form\.bankAccountId/);
  assert.match(transfers, /<BankAccountSelect label="From bank account"/);
  assert.match(transfers, /<BankAccountSelect label="To bank account"/);
  assert.match(cheques, /<BankAccountSelect label="Bank account"/);
  assert.match(paymentRuns, /<BankAccountSelect label="Bank account"/);
  assert.match(recs, /runForm\.bankAccountId[\s\S]*<Select[\s\S]*label="Period"/);
  assert.match(cashbook, /allowCreate=\{false\}/);
});
