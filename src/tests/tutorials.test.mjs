import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInvoicePractice, createInvoiceTutorial } from '../shared/tutorials/scripts/createInvoice.js';
import { TUTORIALS } from '../shared/tutorials/tutorials.js';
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

test('each tutorial has a unique id and a caption on every step', () => {
  assert.equal(new Set(TUTORIALS.map((tutorial) => tutorial.id)).size, TUTORIALS.length);
  for (const step of createInvoiceTutorial.steps) assert.ok(step.caption && step.find && step.do);
});
