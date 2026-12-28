import test from 'node:test';
import assert from 'node:assert/strict';

import { prefillHref, readPrefill } from '../shared/navigation/prefill.js';
import { dueDateFromTerms } from '../shared/utils/dueDate.js';
import { allocationsAfterTotalChange, suggestAllocation, totalFromAllocations } from '../features/transactions/utils/paymentAmounts.js';
import {
  billFromOperational,
  creditNoteFromInvoice,
  findMentionedDocument,
  invoiceFromOperational,
  operationalFromSource,
  receiptFromInvoice,
  settlementNote,
  suggestNoteAmount,
  vendorPaymentFromBill,
} from '../features/transactions/utils/sourcePrefill.js';
import { hydrateOperationalDraft } from '../features/transactions/utils/draftHydration.js';
import { getPhase1ModuleConfig } from '../features/transactions/phase1/moduleConfigs.js';
import { hasBlankLines, makeEmptyForm, partnerRoleOf, sanitizePayload, withPartner } from '../features/transactions/phase1/helpers.js';

const ID = '11111111-1111-4111-8111-111111111111';
const PARTNER = '22222222-2222-4222-8222-222222222222';
const TODAY = '2026-12-28';

const invoice = (over = {}, extra = {}) => ({
  invoice: { id: ID, invoice_no: 'INV-7', customer_id: PARTNER, status: 'issued', total: '500.00', ...over },
  lines: [],
  allocations_summary: { paid: 180, outstanding: 320 },
  ...extra,
});

test('a prefill link names the record and is ignored when malformed', () => {
  assert.equal(prefillHref('/x', { type: 'invoice', id: ID }), `/x?from=invoice%3A${ID}`);
  assert.equal(prefillHref('/x', { partnerId: PARTNER }), `/x?partner=${PARTNER}`);
  assert.equal(prefillHref('/x'), '/x');
  assert.deepEqual(readPrefill(new URLSearchParams({ from: `invoice:${ID}` })), { type: 'invoice', id: ID, partnerId: '' });
  assert.deepEqual(readPrefill(new URLSearchParams('from=invoice:../users&partner=1')), { type: '', id: '', partnerId: '' });
});

test('a receipt opened from an invoice takes the customer and only what is still owed', () => {
  const receipt = receiptFromInvoice(invoice());
  assert.equal(receipt.customerId, PARTNER);
  assert.equal(receipt.amountTotal, '320.00');
  assert.equal(receipt.memo, 'Payment for INV-7');
  assert.deepEqual(receipt.allocations, [{ invoiceId: ID, amountApplied: '320.00' }]);
});

test('no amount is filled in for a paid or draft invoice, and the form says why', () => {
  const paid = invoice({ status: 'paid' }, { allocations_summary: { outstanding: 0 } });
  assert.deepEqual(receiptFromInvoice(paid).allocations, []);
  assert.match(settlementNote('invoice', paid), /Nothing is outstanding/);
  assert.match(settlementNote('invoice', invoice({ status: 'draft' })), /has not been issued/);
});

test('a vendor payment opened from a bill takes the vendor and balance', () => {
  const payment = vendorPaymentFromBill({ bill: { id: ID, bill_no: 'BILL-3', vendor_id: PARTNER, status: 'issued' }, lines: [], outstanding: '75.50' });
  assert.equal(payment.formData.vendorId, PARTNER);
  assert.equal(payment.formData.amountTotal, '75.50');
  assert.deepEqual(payment.allocations, [{ billId: ID, amountApplied: '75.50' }]);
});

test('totals and allocations stay in step without exceeding a balance', () => {
  assert.equal(totalFromAllocations([{ amountApplied: '10.10' }, { amountApplied: '' }, { amountApplied: '0.20' }]), '10.30');
  assert.equal(suggestAllocation({ openBalance: '320', total: '100', totalIsManual: true }), '100.00');
  assert.equal(suggestAllocation({ openBalance: '320', total: '100', totalIsManual: false }), '320.00');
  const change = (nextTotal, applied = '320.00') => allocationsAfterTotalChange({ allocations: [{ invoiceId: ID, amountApplied: applied }], previousTotal: '320.00', nextTotal, openBalance: '320.00' })[0].amountApplied;
  assert.equal(change('150'), '150.00');
  assert.equal(change('900'), '320.00');
  assert.equal(change('150', '40.00'), '40.00');
});

test('a credit note takes tax out of prices that included it only on the invoice', () => {
  const line = { description: 'Desk', quantity: '2.000000', unit_price: '115.00', revenue_account_id: ID, tax_amount: '30.00', tax_code: { calculation_method: 'exclusive' }, display_amounts: { pricing_mode: 'inclusive', taxable_amount: '200.00' } };
  const [net] = creditNoteFromInvoice(invoice({}, { lines: [line] })).lines;
  assert.equal(net.quantity, '2');
  assert.equal(net.unitPrice, '100');
});

const order = {
  header: { id: ID, document_no: 'PO-9', counterparty_partner_id: PARTNER, currency_code: 'GHS', primary_account_id: 'clearing', due_date: '2026-01-01' },
  lines: [{ description: 'Paper', quantity: '3.000000', unit_price: '10.00', account_id: 'stock', item_id: 'item', tax_code_id: 'vat', account: { type: 'EXPENSE' } }],
};

test('orders carry partner, lines and the source link, and drop past due dates', () => {
  const receipt = operationalFromSource('goodsReceipts', 'purchaseOrder', order, TODAY);
  assert.equal(receipt.partnerId, PARTNER);
  assert.equal(receipt.sourceDocumentId, ID);
  assert.equal(receipt.reference, 'PO-9');
  assert.equal(receipt.dueDate, '');
  assert.equal(receipt.lines[0].taxCodeId, '');
  assert.equal(receipt.lines[0].lineTotal, 30);
  assert.equal(operationalFromSource('returns', 'purchaseOrder', order, TODAY).returnType, 'purchase_return');
});

test('a bill from a goods receipt clears the receipt account instead of repeating the cost', () => {
  assert.equal(billFromOperational('goodsReceipt', order, TODAY).lines[0].expenseAccountId, 'clearing');
  assert.equal(billFromOperational('purchaseOrder', order, TODAY).lines[0].expenseAccountId, 'stock');
  assert.equal(invoiceFromOperational('salesOrder', order, TODAY).lines[0].revenueAccountId, '');
});

test('a note finds the document it was raised for and never offers more than either balance', () => {
  const rows = [{ id: 'a', invoice_no: 'INV-1', outstanding: '40.00' }, { id: 'b', invoice_no: 'INV-12', outstanding: '90.00' }];
  assert.equal(findMentionedDocument(rows, 'invoice', 'Credit for INV-12').id, 'b');
  assert.equal(findMentionedDocument(rows, 'invoice', 'Goodwill'), null);
  assert.equal(suggestNoteAmount(rows[1], 'invoice', '60'), '60.00');
  assert.equal(suggestNoteAmount(rows[0], 'invoice', '60'), '40.00');
});

test('payment terms give a due date across month ends', () => {
  assert.equal(dueDateFromTerms('2026-12-28', 30), '2027-01-27');
  assert.equal(dueDateFromTerms('2026-12-28', null), '');
});

test('returns, refunds and advances ask for the right kind of partner', () => {
  const role = (key, form) => partnerRoleOf(getPhase1ModuleConfig(key), form);
  assert.equal(role('returns', { returnType: 'purchase_return' }), 'vendor');
  assert.equal(role('refunds', { refundType: 'customer_refund' }), 'customer');
  assert.equal(role('advances', { advanceType: 'staff' }), null);
  assert.equal(role('purchaseOrders', {}), 'vendor');
  assert.equal(hasBlankLines({ lines: [{ description: '', unitPrice: 0 }] }), true);
  assert.equal(hasBlankLines({ lines: [{ description: 'Paper' }] }), false);
});

test('editing an order draft keeps its line totals', () => {
  const draft = hydrateOperationalDraft({ header: order.header, lines: [{ ...order.lines[0], line_total: '30.00' }] });
  assert.equal(Number(draft.lines[0].lineTotal), 30);
});

test('a refund opened from a receipt or debit note is filled in and linked to it', () => {
  const refund = { refunded: '10.00', available: '40.00', settlementAccountId: 'holding' };
  const fromReceipt = operationalFromSource('refunds', 'customerReceipt', { customerReceipt: { id: ID, receipt_no: 'RCPT-1', customer_id: PARTNER, cash_account_id: 'bank', currency_code: 'GHS' }, refund }, TODAY);
  assert.deepEqual(fromReceipt, {
    refundType: 'customer_refund', refundSourceType: 'customer_receipt', refundSourceId: ID, partnerId: PARTNER, cashAccountId: 'bank',
    primaryAccountId: 'holding', amountTotal: '40.00', currencyCode: 'GHS', reference: 'RCPT-1', memo: 'Refund of Customer receipt RCPT-1',
  });
  const fromNote = operationalFromSource('refunds', 'debitNote', { id: ID, debit_note_no: 'DN-1', vendor_id: PARTNER, refund }, TODAY);
  assert.equal(fromNote.refundType, 'vendor_refund');
  assert.equal(fromNote.partnerId, PARTNER);

  const config = getPhase1ModuleConfig('refunds');
  const form = { ...makeEmptyForm(config), ...fromReceipt };
  assert.equal(sanitizePayload(config, form).refundSourceId, ID);
  assert.equal(sanitizePayload(config, withPartner(form, 'other')).refundSourceId, undefined);
});
