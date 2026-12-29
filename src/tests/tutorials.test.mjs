import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInvoicePractice } from '../shared/tutorials/scripts/createInvoice.js';
import { TUTORIALS } from '../shared/tutorials/tutorials.js';
import { postJournalTutorial } from '../shared/tutorials/scripts/accounting.js';
import { tutorialStore } from '../shared/tutorials/tutorialStore.js';
import { cartTotal, lineWithoutPrice, priceByItem } from '../features/commerce/utils/cart.js';
import { isCashAmount, shiftCloseMessage } from '../features/commerce/utils/shiftClose.js';
import { withPeriodIds } from '../features/accounting/imports/utils/journalCsv.js';
import { contractApproval } from '../features/compliance/utils/contractStatus.js';
import { stockCountActions, stockTransactionActions, transferActions } from '../features/inventory/utils/stockTransaction.js';
import { PERMISSIONS } from '../app/constants/permissions.js';
import { endpoints } from '../shared/api/endpoints.js';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relative) => fs.readFileSync(path.join(SRC, relative), 'utf8');
const { invoices } = endpoints.modules.transactions;

const draft = {
  customerId: 'practice-customer-1', invoiceDate: '2026-01-05', dueDate: '2026-02-04', pricingMode: 'exclusive',
  lines: [{ description: 'Office chairs', quantity: '4', unitPrice: '250', revenueAccountId: 'practice-account-1', taxCodeId: 'practice-tax' }]
};

test('the invoice screens still have every field and button the tutorial uses', () => {
  const create = read('features/transactions/pages/InvoiceCreate.jsx');
  for (const label of ['Customer', 'Due date', 'Description', 'Revenue account', 'Tax code', 'Quantity', 'Unit price']) {
    assert.ok(create.includes(`label="${label}"`), `InvoiceCreate has no "${label}" field`);
  }
  for (const text of ['Create invoice', 'Add line', 'Grand total']) assert.ok(create.includes(text), `InvoiceCreate has no "${text}"`);
  assert.match(read('features/transactions/pages/InvoiceList.jsx'), /New Invoice\s*<\/Button>/);
  assert.match(read('features/transactions/workflow/resolveTransactionActions.js'), /label: 'Submit for Approval'/);
});

test('practice data returns the invoice that was entered, with its tax', async () => {
  const http = createInvoicePractice();
  const { data: created } = await http.post(invoices.create, draft);
  const { data } = await http.get(invoices.detail(created.id));
  assert.equal(data.invoice.status, 'draft');
  assert.deepEqual(data.detail_meta.totals, { subtotal: 1000, tax_total: 150, total: 1150 });
});

test('practice data refuses changes the tutorial does not make', async () => {
  const http = createInvoicePractice();
  await assert.rejects(http.post(invoices.issue('practice-invoice')), /not part of the tutorial/);
  await assert.rejects(http.delete('/anything'), /not part of the tutorial/);
});

test('each tutorial has a unique id and a different caption on every step', () => {
  assert.equal(new Set(TUTORIALS.map((tutorial) => tutorial.id)).size, TUTORIALS.length);
  for (const { id, steps, permissions, summary, doneMessage, tryIt } of TUTORIALS) {
    for (const step of steps) assert.ok(step.caption && step.find && step.do, id);
    assert.equal(new Set(steps.map((step) => step.caption)).size, steps.length, `${id} repeats a caption`);
    assert.ok(summary && doneMessage && tryIt.to && permissions.every(Boolean), id);
    for (const step of steps) if ('needs' in step) assert.ok(step.needs, `${id} asks for a permission that does not exist`);
  }
});

const sourceFiles = (folder) => fs.readdirSync(path.join(SRC, folder), { withFileTypes: true, recursive: true })
  .filter((entry) => entry.isFile() && /\.jsx?$/.test(entry.name))
  .map((entry) => path.join(entry.parentPath, entry.name));

test('the screens still have every field and button the tutorials use', () => {
  const screens = [...sourceFiles('features'), ...sourceFiles('pages'), ...sourceFiles('shared/components'), ...sourceFiles('app/navigation')]
    .map((file) => fs.readFileSync(file, 'utf8')).join('\n');
  const missing = [];
  // These names are put together from sample data or settings when the page is drawn.
  const drawn = /^(View kofi@example\.com|Manage Sales Assistant|Select transactions\..*|[A-Z]+-\d+|Office Chair|Kofi Owusu|Finance Manager|(New|Create) (Expense|Quotation|Return|Refund|Purchase Requisition|Goods Receipt|Petty Cash Voucher|Advance)|Send 1 by email|(Check|Import) accounts|Amount \(GHS\)|Prepare \d{4}|Download DT107A|Target cost center|Code sent to .*)$/;
  for (const { id, steps } of TUTORIALS) {
    for (const { find } of steps) {
      if (!['field', 'button'].includes(find.kind) || drawn.test(find.text)) continue;
      const text = find.text.replace(/ ?\($/, '');
      if (!screens.includes(text) && !screens.includes(text.replaceAll('&', '&amp;'))) missing.push(`${id}: ${text}`);
    }
  }
  assert.deepEqual(missing, []);
});

test('a tutorial ends before the first step the user may not do', () => {
  const store = tutorialStore.getState();
  store.start(postJournalTutorial, (permission) => permission !== PERMISSIONS.accountingJournalApprove);
  assert.equal(tutorialStore.getState().tutorial.steps.at(-1).find.text, 'Submit for approval');
  store.stop();
});

test('the shop register uses the price list and refuses a line without a price', () => {
  const prices = priceByItem([{ itemId: 'a', unitPrice: '2.50' }]);
  assert.equal(Number(prices.get?.('a') ?? prices.a), 2.5);
  assert.equal(cartTotal([{ quantity: 2, unitPrice: '2.50' }, { quantity: 1, unitPrice: 3 }]), 8);
  assert.ok(lineWithoutPrice([{ name: 'Chair', quantity: 1, unitPrice: '' }]));
});

test('closing a shift takes a cash amount and says if the till is over or short', () => {
  assert.ok(isCashAmount('700.00') && isCashAmount('0'));
  assert.ok(!isCashAmount('') && !isCashAmount('-5') && !isCashAmount('abc'));
  const money = (value) => `GHS ${value}`;
  assert.notEqual(shiftCloseMessage('5.00', money), shiftCloseMessage('-5.00', money));
});

test('a stock transaction offers only the step the server accepts next', () => {
  const all = { manage: true, approve: true, post: true };
  const offered = (txn, may = all) => Object.entries(stockTransactionActions(txn, may)).filter(([, on]) => on).map(([name]) => name);
  assert.deepEqual(offered({ status2: 'draft' }), ['submit', 'void']);
  assert.deepEqual(offered({ status2: 'submitted' }), ['approve', 'void']);
  assert.deepEqual(offered({ status2: 'approved' }), ['post', 'void']);
  assert.deepEqual(offered({ status2: 'posted' }), ['reverse']);
  assert.deepEqual(offered({ status2: 'posted', reversed_txn_id: 'x' }), []);
  assert.deepEqual(offered({ status2: 'submitted' }, { ...all, approve: false }), ['void']);
});

test('transfers and stock counts offer the next step only', () => {
  const all = { manage: true, approve: true, post: true };
  const offered = (actions) => Object.keys(actions).filter((key) => actions[key]);
  assert.deepEqual(offered(transferActions('draft', all)), ['submit', 'cancel']);
  assert.deepEqual(offered(transferActions('posted', all)), []);
  assert.deepEqual(offered(stockCountActions('submitted', all)), ['approve']);
  assert.deepEqual(offered(stockCountActions('approved', { ...all, post: false })), []);
});

test('imported journals get the period their date falls in', () => {
  const periods = [{ id: 'p1', start_date: '2026-01-01', end_date: '2026-01-31' }];
  const { csvText, unmatched } = withPeriodIds('entryDate,memo\n2026-01-15,Rent\n2026-03-01,Late', periods);
  assert.deepEqual(csvText.split('\n'), ['entryDate,memo,periodId', '2026-01-15,Rent,p1', '2026-03-01,Late,']);
  assert.deepEqual(unmatched, [{ line: 3, date: '2026-03-01' }]);
});

test('a revenue contract shows where its approval stands', () => {
  const contract = { workflow_document_id: 'd1' };
  const events = [{ event_type: 'WORKFLOW_APPROVED', occurred_at: '2026-01-02' }, { event_type: 'WORKFLOW_SUBMITTED', occurred_at: '2026-01-01' }];
  assert.equal(contractApproval({}, null, []), 'missing');
  assert.equal(contractApproval(contract, null, events), 'approved');
  assert.equal(contractApproval(contract, 'in_review', events), 'in_review');
});
