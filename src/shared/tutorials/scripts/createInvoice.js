import { PERMISSIONS } from '../../../app/constants/permissions.js';
import { ROUTES } from '../../../app/constants/routes.js';
import { endpoints } from '../../api/endpoints.js';
import { computeDocumentSummary } from '../../tax/frontendTax.js';
import { getBaseCurrency } from '../../utils/baseCurrency.js';
import { createPracticeHttp } from '../practiceApi.js';
import { button, field, heading, sideLink, textRow } from '../tutorialEngine.js';

const INVOICE_ID = 'practice-invoice';
const customers = [
  { id: 'practice-customer-1', type: 'customer', name: 'Sunrise Stores (sample)', payment_terms_id: 'practice-terms' },
  { id: 'practice-customer-2', type: 'customer', name: 'Harbour Foods (sample)', payment_terms_id: 'practice-terms' }
];
const accounts = [
  { id: 'practice-account-1', code: '4000', name: 'Sales Revenue', account_type_code: 'REVENUE', status: 'active' },
  { id: 'practice-account-2', code: '4100', name: 'Service Income', account_type_code: 'REVENUE', status: 'active' }
];
const taxCodes = [
  { id: 'practice-tax', code: 'SAMPLE', name: 'Sample tax 15%', rate: 15, tax_type: 'VAT', status: 'active' }
];

const isoDay = (offset) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);

function listRow(id, number, customer, offset, total, status) {
  return {
    id, invoice_no: number, customer_name: customer.name, status, total,
    invoice_date: isoDay(offset), due_date: isoDay(offset + 30), currency_code: getBaseCurrency()
  };
}

/** What the server would send back for the invoice the tutorial just created. */
function invoiceDetail(body) {
  const summary = computeDocumentSummary({ lines: body.lines, taxCodes, pricingMode: body.pricingMode });
  const totals = { subtotal: summary.subtotal, tax_total: summary.taxTotal, total: summary.grandTotal };
  return {
    invoice: {
      ...totals,
      id: INVOICE_ID,
      invoice_no: 'INV-SAMPLE',
      status: 'draft',
      customer_id: body.customerId,
      customer_name: customers.find((customer) => customer.id === body.customerId)?.name,
      invoice_date: body.invoiceDate,
      due_date: body.dueDate,
      memo: body.memo,
      currency_code: getBaseCurrency(),
      created_at: new Date().toISOString()
    },
    lines: summary.lines.map((line, index) => {
      const account = accounts.find((item) => item.id === line.revenueAccountId);
      const tax = taxCodes.find((item) => item.id === line.taxCodeId);
      return {
        id: `practice-line-${index + 1}`,
        line_no: index + 1,
        description: line.description,
        quantity: line.quantity,
        unit_price: line.unitPrice,
        account_code: account?.code,
        account_name: account?.name,
        tax_code_code: tax?.code,
        taxable_amount: line._calc.taxableBase,
        tax_amount: line._calc.taxAmount,
        taxes: tax ? [{ tax_rate: tax.rate }] : []
      };
    }),
    allocations_summary: { paid: 0, outstanding: summary.grandTotal },
    detail_meta: { totals }
  };
}

export function createInvoicePractice() {
  let created = null;
  const { invoices } = endpoints.modules.transactions;
  const { partners, paymentConfig } = endpoints.modules.business;
  return createPracticeHttp([
    { method: 'get', path: partners.list(), reply: () => customers },
    { method: 'get', path: partners.taxProfile(customers[0].id), reply: () => ({}) },
    { method: 'get', path: paymentConfig.paymentTerms, reply: () => [{ id: 'practice-terms', name: 'Net 30', net_days: 30 }] },
    { method: 'get', path: endpoints.accounting.accounts.list(), reply: () => accounts },
    { method: 'get', path: endpoints.accounting.tax.codes(), reply: () => taxCodes },
    { method: 'get', path: endpoints.core.settings.onboarding.get, reply: () => ({ required: false }) },
    { method: 'get', path: invoices.list(), reply: () => [
      listRow('practice-invoice-a', 'INV-0002', customers[1], -6, 1840, 'issued'),
      listRow('practice-invoice-b', 'INV-0001', customers[0], -41, 960, 'paid')
    ] },
    { method: 'post', path: invoices.create, reply: (body) => {
      created = invoiceDetail(body);
      return { id: INVOICE_ID };
    } },
    { method: 'get', path: invoices.detail(INVOICE_ID), reply: () => created }
  ]);
}

export const createInvoiceTutorial = {
  id: 'create-invoice',
  title: 'Create an invoice',
  summary: 'Pick a customer, add what you sold, check the total and save the draft.',
  duration: 'About 1 minute',
  permissions: [PERMISSIONS.transactionsInvoiceManage],
  createPractice: createInvoicePractice,
  tryIt: { label: 'Create a real invoice', to: ROUTES.invoiceNew },
  doneMessage: 'You have seen how to create an invoice. Next, submit it for approval if your company uses approvals, then issue it to the customer.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.invoices), caption: 'Open Invoices from the side menu.' },
    { do: 'click', find: button('New Invoice'), caption: 'This page lists all your invoices. Click New Invoice to start one.' },
    { do: 'choose', find: field('Customer'), value: customers[0].id, caption: 'Choose the customer you are billing.' },
    { do: 'point', find: field('Due date'), caption: 'The due date fills in from the customer\'s payment terms. You can change it.' },
    { do: 'type', find: field('Description'), value: 'Office chairs', caption: 'Describe what you sold.' },
    { do: 'choose', find: field('Revenue account'), value: accounts[0].id, caption: 'Choose the revenue account this sale belongs to.' },
    { do: 'choose', find: field('Tax code'), value: taxCodes[0].id, caption: 'If tax applies, choose the tax code. The rate fills in for you.' },
    { do: 'type', find: field('Quantity'), value: 4, caption: 'Enter the quantity.' },
    { do: 'type', find: field('Unit price'), value: 250, caption: 'Enter the price of one item.' },
    { do: 'point', find: button('Add line'), caption: 'If you sold more than one thing, Add line gives you another row.' },
    { do: 'point', find: textRow('Grand total'), caption: 'The total and the tax are worked out as you type. Check them here.' },
    { do: 'click', find: button('Create invoice'), caption: 'When everything looks right, click Create invoice.' },
    { do: 'point', find: heading('INV-SAMPLE'), caption: 'The invoice is saved as a draft. Drafts can still be edited and are not in your books yet.' },
    { do: 'point', find: button('Submit for Approval'), caption: 'From here you send it for approval, and then issue it to the customer.' }
  ]
};
