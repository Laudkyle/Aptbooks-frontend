import { ROUTES } from '../../../app/constants/routes.js';
import { moneyString, moneyStringFromUnits, moneyUnits } from '../../../shared/finance/money.js';
import { trimNumber } from '../../../shared/utils/labels.js';
import { getDocumentNumber, getDocumentOutstanding, getDocumentSettlementBasis, getDocumentTotal } from './documentDisplay.js';
import { hydrateBillDraft, hydrateInvoiceDraft, lineTaxFields } from './draftHydration.js';

export const SOURCE_TYPES = {
  invoice: { label: 'invoice', route: ROUTES.invoiceDetail },
  bill: { label: 'bill', route: ROUTES.billDetail },
  quotation: { label: 'quotation', route: ROUTES.quotationDetail },
  salesOrder: { label: 'sales order', route: ROUTES.salesOrderDetail },
  purchaseRequisition: { label: 'purchase requisition', route: ROUTES.purchaseRequisitionDetail },
  purchaseOrder: { label: 'purchase order', route: ROUTES.purchaseOrderDetail },
  goodsReceipt: { label: 'goods receipt', route: ROUTES.goodsReceiptDetail },
  customerReceipt: { label: 'customer receipt', route: ROUTES.customerReceiptDetail },
  vendorPayment: { label: 'vendor payment', route: ROUTES.vendorPaymentDetail },
  creditNote: { label: 'credit note', route: ROUTES.creditNoteDetail },
  debitNote: { label: 'debit note', route: ROUTES.debitNoteDetail },
};

/** Which records each order-type form can be filled in from. */
export const OPERATIONAL_SOURCES = {
  salesOrders: ['quotation'],
  purchaseOrders: ['purchaseRequisition'],
  goodsReceipts: ['purchaseOrder'],
  returns: ['salesOrder', 'purchaseOrder'],
  refunds: ['customerReceipt', 'vendorPayment', 'creditNote', 'debitNote'],
};

// How a refund names the record its money comes from, as the server expects it.
const REFUND_SOURCES = {
  customerReceipt: { refundSourceType: 'customer_receipt', refundType: 'customer_refund', numberField: 'receipt_no' },
  vendorPayment: { refundSourceType: 'vendor_payment', refundType: 'vendor_refund', numberField: 'payment_no' },
  creditNote: { refundSourceType: 'credit_note', refundType: 'customer_refund', numberField: 'credit_note_no' },
  debitNote: { refundSourceType: 'debit_note', refundType: 'vendor_refund', numberField: 'debit_note_no' },
};

function headerOf(type, detail = {}) {
  if (type === 'invoice') return detail.invoice ?? {};
  if (type === 'bill') return detail.bill ?? {};
  if (type === 'creditNote' || type === 'debitNote') return detail;
  if (type === 'customerReceipt' || type === 'vendorPayment') return detail[type] ?? {};
  return detail.header ?? {};
}

export function describeSource(type, detail) {
  const config = SOURCE_TYPES[type];
  if (!config || !detail) return null;
  const header = headerOf(type, detail);
  return {
    type,
    label: config.label,
    number: header.document_no || header[REFUND_SOURCES[type]?.numberField] || (header.id ? getDocumentNumber(header, type) : ''),
    href: header.id ? config.route(header.id) : null,
    currency: header.currency_code ?? '',
    sourceDocumentId: header.source_document_id ?? '',
  };
}

function numberOf(type, detail) {
  return describeSource(type, detail)?.number ?? '';
}

function titleOf(type, detail) {
  const label = SOURCE_TYPES[type].label;
  return `${label[0].toUpperCase()}${label.slice(1)} ${numberOf(type, detail)}`.trim();
}

/** What is still owed on an invoice or bill, net of withholding and earlier settlements. */
export function openBalanceOf(type, detail = {}) {
  const header = headerOf(type, detail);
  return detail.outstanding
    ?? detail.allocations_summary?.outstanding
    ?? getDocumentOutstanding(header, type)
    ?? getDocumentSettlementBasis(header, type)
    ?? getDocumentTotal(header, type)
    ?? 0;
}

function settlement(type, detail) {
  const open = moneyString(openBalanceOf(type, detail));
  const payable = headerOf(type, detail).status === 'issued' && moneyUnits(open) > 0n;
  return {
    amountTotal: payable ? open : '',
    memo: payable ? `Payment for ${numberOf(type, detail)}` : '',
    allocations: payable ? [{ [`${type}Id`]: headerOf(type, detail).id, amountApplied: open }] : [],
  };
}

export function receiptFromInvoice(detail) {
  return { customerId: headerOf('invoice', detail).customer_id ?? '', ...settlement('invoice', detail) };
}

export function vendorPaymentFromBill(detail) {
  const { allocations, ...amounts } = settlement('bill', detail);
  return { formData: { vendorId: headerOf('bill', detail).vendor_id ?? '', ...amounts }, allocations };
}

/** Why a payment form could not take an amount from its invoice or bill. */
export function settlementNote(type, detail) {
  if (!detail || settlement(type, detail).allocations.length) return '';
  const label = SOURCE_TYPES[type].label;
  return moneyUnits(openBalanceOf(type, detail)) > 0n
    ? `This ${label} has not been issued, so no payment can be applied to it yet.`
    : `Nothing is outstanding on this ${label}, so no amount was filled in.`;
}

function tidyAmounts(line) {
  return { quantity: trimNumber(line.quantity, '1'), unitPrice: trimNumber(line.unit_price ?? line.unitPrice, '0') };
}

/**
 * Quantity and price without tax, for forms that do not carry the source's tax
 * setting. Prices have two decimals, so when the net amount does not divide
 * evenly the line becomes one unit at the exact net amount.
 */
function netAmounts(line) {
  if (line.display_amounts?.pricing_mode !== 'inclusive') return tidyAmounts(line);
  const net = moneyUnits(line.display_amounts.taxable_amount ?? line.taxable_amount ?? '0');
  const quantity = Number(line.quantity ?? 1);
  if (Number.isInteger(quantity) && quantity > 0 && net % BigInt(quantity) === 0n) {
    return { quantity: String(quantity), unitPrice: trimNumber(moneyStringFromUnits(net / BigInt(quantity))) };
  }
  return { quantity: '1', unitPrice: trimNumber(moneyStringFromUnits(net)) };
}

// Credit and debit notes follow each tax code's own setting, so a price that
// included tax only because of the invoice's setting has to be taken net.
function noteLine(sourceLine, hydratedLine) {
  const codeIsInclusive = sourceLine.tax_code?.calculation_method === 'inclusive';
  return { ...hydratedLine, ...(codeIsInclusive ? tidyAmounts(sourceLine) : netAmounts(sourceLine)), taxAmount: sourceLine.tax_amount ?? 0 };
}

export function creditNoteFromInvoice(detail) {
  const draft = hydrateInvoiceDraft(detail);
  return {
    customerId: draft.customerId,
    memo: `Credit for ${numberOf('invoice', detail)}`,
    lines: draft.lines.map((line, index) => noteLine(detail.lines[index], line)),
  };
}

export function debitNoteFromBill(detail) {
  const draft = hydrateBillDraft(detail);
  return {
    vendorId: draft.vendorId,
    memo: `Debit for ${numberOf('bill', detail)}`,
    lines: draft.lines.map((line, index) => noteLine(detail.lines[index], line)),
  };
}

function laterDate(value, today) {
  const date = value ? String(value).slice(0, 10) : '';
  return date >= today ? date : '';
}

function documentLines(detail, accountField, accountOf) {
  return (detail.lines ?? []).map((line) => ({
    description: line.description ?? '',
    ...tidyAmounts(line),
    [accountField]: accountOf(line),
    itemId: line.item_id ?? '',
    ...lineTaxFields(line),
  }));
}

function sharedHeader(type, detail, today) {
  const header = headerOf(type, detail);
  const memo = [titleOf(type, detail), header.memo].filter(Boolean).join(': ');
  return { dueDate: laterDate(header.due_date, today), memo, pricingMode: detail.detail_meta?.tax?.pricing_mode === 'inclusive' ? 'inclusive' : 'exclusive' };
}

export function invoiceFromOperational(type, detail, today) {
  // The invoice form offers revenue accounts only, so any other account is left for the user to choose.
  const revenueAccount = (line) => (/^(revenue|income)/i.test(line.account?.type ?? 'revenue') ? line.account_id ?? '' : '');
  return {
    customerId: headerOf(type, detail).counterparty_partner_id ?? '',
    ...sharedHeader(type, detail, today),
    lines: documentLines(detail, 'revenueAccountId', revenueAccount),
  };
}

export function billFromOperational(type, detail, today) {
  const header = headerOf(type, detail);
  // Posting a goods receipt already recorded the cost against a clearing
  // account. The bill clears that account; it must not record the cost again.
  const accountOf = (line) => (type === 'goodsReceipt' ? header.primary_account_id : line.account_id) ?? '';
  return {
    vendorId: header.counterparty_partner_id ?? '',
    ...sharedHeader(type, detail, today),
    supplierReference: header.reference ?? '',
    lines: documentLines(detail, 'expenseAccountId', accountOf),
  };
}

function refundFromSource(type, detail) {
  const header = headerOf(type, detail);
  const { refundSourceType, refundType } = REFUND_SOURCES[type];
  const available = moneyString(detail.refund?.available ?? 0);
  return {
    refundType,
    refundSourceType,
    refundSourceId: header.id ?? '',
    partnerId: header.customer_id ?? header.vendor_id ?? '',
    cashAccountId: header.cash_account_id ?? '',
    primaryAccountId: detail.refund?.settlementAccountId ?? '',
    amountTotal: moneyUnits(available) > 0n ? available : '',
    currencyCode: header.currency_code ?? '',
    reference: numberOf(type, detail),
    memo: `Refund of ${titleOf(type, detail)}`,
  };
}

export function operationalFromSource(moduleKey, type, detail, today) {
  if (moduleKey === 'refunds') return refundFromSource(type, detail);
  const header = headerOf(type, detail);
  // A goods receipt posts the net cost only; tax is recorded on the bill.
  const withoutTax = moduleKey === 'goodsReceipts';
  return {
    partnerId: header.counterparty_partner_id ?? '',
    dueDate: laterDate(header.due_date, today),
    reference: numberOf(type, detail),
    memo: header.memo ?? '',
    currencyCode: header.currency_code ?? '',
    sourceDocumentId: header.id ?? '',
    ...(moduleKey === 'returns' ? { returnType: type === 'purchaseOrder' ? 'purchase_return' : 'sales_return' } : {}),
    lines: (detail.lines ?? []).map((line) => {
      const amounts = withoutTax ? netAmounts(line) : tidyAmounts(line);
      return {
        description: line.description ?? '',
        ...amounts,
        lineTotal: Number((Number(amounts.quantity) * Number(amounts.unitPrice)).toFixed(2)),
        accountId: line.account_id ?? '',
        itemId: line.item_id ?? '',
        taxCodeId: withoutTax ? '' : line.tax_code_id ?? '',
      };
    }),
  };
}

/** The invoice or bill a credit or debit note was raised for, going by the number in its memo. */
export function findMentionedDocument(rows, kind, text) {
  const words = new Set(String(text ?? '').split(/[\s,;:()]+/).filter(Boolean));
  return rows.find((row) => words.has(String(getDocumentNumber(row, kind)))) ?? null;
}

/** The most of a note that can go against one invoice or bill. */
export function suggestNoteAmount(row, kind, remaining) {
  if (!row) return '';
  const open = moneyUnits(getDocumentOutstanding(row, kind) ?? getDocumentTotal(row, kind) ?? 0);
  const left = moneyUnits(remaining || 0);
  const amount = open < left ? open : left;
  return amount > 0n ? moneyStringFromUnits(amount) : '';
}
