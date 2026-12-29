import { PERMISSIONS } from '../../../app/constants/permissions.js';
import { ROUTES } from '../../../app/constants/routes.js';
import { endpoints } from '../../api/endpoints.js';
import { accounts, byId, currency, customers, documentRoutes, get, id, isoDay, methods, now, post, practice, put, taxCodes, terms } from '../sampleData.js';
import { button, field, heading, sideLink } from '../tutorialEngine.js';

const { transactions, business } = endpoints.modules;

function draftInvoice(state) {
  const totals = { subtotal: 1000, tax_total: 150, total: 1150 };
  return {
    invoice: {
      ...totals, ...state, id: id('invoice'), invoice_no: 'INV-0003', customer_id: customers[0].id, customer_name: customers[0].name,
      invoice_date: isoDay(), due_date: isoDay(30), currency_code: currency(), created_at: now()
    },
    lines: [{
      id: id('line'), line_no: 1, description: 'Office chairs', quantity: 4, unit_price: 250, account_code: accounts.sales.code,
      account_name: accounts.sales.name, tax_code_code: taxCodes[0].code, taxable_amount: 1000, tax_amount: 150, taxes: [{ tax_rate: 15 }]
    }],
    allocations_summary: { paid: 0, outstanding: 1150 },
    detail_meta: { totals }
  };
}

export const issueInvoiceTutorial = {
  id: 'issue-invoice',
  title: 'Submit, approve and issue an invoice',
  summary: 'Take a draft invoice through approval and issue it to the customer.',
  permissions: [PERMISSIONS.transactionsInvoiceManage],
  createPractice() {
    const { invoices } = transactions;
    const flow = documentRoutes({ paths: invoices, documentId: id('invoice'), last: 'issue', present: (_, state) => draftInvoice(state) });
    return practice([
      ...flow,
      get(invoices.list(), async () => {
        const { invoice } = flow[1].reply();
        return [invoice];
      })
    ]);
  },
  tryIt: { label: 'Open my invoices', to: ROUTES.invoices },
  doneMessage: 'You have seen an invoice go from draft to issued. Once it is issued, it is in your books and the customer owes it.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.invoices), caption: 'Open Invoices from the side menu.' },
    { do: 'click', find: button('INV-0003'), caption: 'This invoice is still a draft. Click its number to open it.' },
    { do: 'click', find: button('Submit for Approval'), caption: 'Check the details, then click Submit for Approval.' },
    { do: 'click', find: button('Confirm'), caption: 'Confirm to send it to the person who approves invoices.' },
    { do: 'click', find: button('Approve'), caption: 'The approver opens the same invoice and clicks Approve.' },
    { do: 'click', find: button('Confirm'), caption: 'Confirm the approval.' },
    { do: 'click', find: button('Issue Invoice'), needs: PERMISSIONS.transactionsInvoiceIssue, caption: 'An approved invoice can be issued. Click Issue Invoice.' },
    { do: 'click', find: button('Confirm'), caption: 'Confirm. This records the sale in your books.' },
    { do: 'point', find: heading('INV-0003'), caption: 'The invoice is now issued. You can print it and send it to the customer.' }
  ]
};

export const addCustomerTutorial = {
  id: 'add-customer',
  title: 'Add a customer',
  summary: 'Save a new customer with their contact details and payment terms.',
  permissions: [PERMISSIONS.partnersManage],
  createPractice() {
    let customer = null;
    const { partners } = business;
    return practice([
      post(partners.create, (body) => {
        customer = { ...body, id: id('customer-new'), payment_terms_id: body.paymentTermsId, payment_terms_name: byId(terms, body.paymentTermsId)?.name, created_at: now() };
        return { id: customer.id };
      }),
      put(partners.taxProfile(id('customer-new')), (body) => body),
      get(partners.detail(id('customer-new')), () => customer),
      get(partners.taxProfile(id('customer-new')), () => ({})),
      get(partners.creditPolicy(id('customer-new')), () => ({}))
    ]);
  },
  tryIt: { label: 'Add a real customer', to: ROUTES.businessCustomers },
  doneMessage: 'You have seen how to add a customer. They can now be chosen on invoices and receipts.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.businessCustomers), caption: 'Open Customers from the side menu.' },
    { do: 'click', find: button('New customer'), caption: 'All your customers are listed here. Click New customer.' },
    { do: 'type', find: field('Business name'), value: 'Bright Homes Ltd', caption: 'Enter the customer\'s name as it should appear on invoices.' },
    { do: 'type', find: field('Partner code'), value: 'BRIGHT', caption: 'Give them a short code. It makes them quick to find.' },
    { do: 'type', find: field('Email'), value: 'accounts@example.com', caption: 'Add the email you send invoices to.' },
    { do: 'type', find: field('Phone'), value: '024 000 0000', caption: 'Add a phone number.' },
    { do: 'choose', find: field('Payment terms'), value: terms[0].id, caption: 'Choose how long they have to pay. New invoices use this to set the due date.' },
    { do: 'choose', find: field('Default receivable account'), value: accounts.receivable.id, caption: 'Choose the account that holds what customers owe you.' },
    { do: 'click', find: button('Create partner'), caption: 'Click Create partner to save.' },
    { do: 'point', find: heading('Bright Homes Ltd'), caption: 'The customer is saved. This page also shows their contacts, addresses and credit limit.' }
  ]
};

const openInvoice = {
  id: id('invoice-open'), invoice_no: 'INV-0002', customer_id: customers[0].id, customer_name: customers[0].name, status: 'issued',
  total: 1150, outstanding: 1150, invoice_date: isoDay(-20), due_date: isoDay(10), currency_code: 'GHS'
};

export const receivePaymentTutorial = {
  id: 'receive-payment',
  title: 'Receive a customer payment',
  summary: 'Record money from a customer and use it to clear their invoice.',
  permissions: [PERMISSIONS.customerReceiptManage],
  createPractice() {
    return practice([
      get(transactions.invoices.list(), () => [openInvoice]),
      get(transactions.customerReceipts.list(), () => []),
      ...documentRoutes({
        paths: transactions.customerReceipts, documentId: id('receipt'), last: 'post',
        present: (body, state) => ({
          customerReceipt: {
            ...state, id: id('receipt'), receipt_no: 'RCT-0001', customer_id: customers[0].id, customer_name: customers[0].name,
            receipt_date: body.receiptDate, amount_total: 1150, currency_code: currency(), memo: body.memo, created_at: now(),
            cash_account_name: accounts.bank.name, cash_account_code: accounts.bank.code, payment_method_name: methods[0].name
          },
          allocations: [{ id: id('allocation'), invoice_id: openInvoice.id, amount_applied: 1150, invoice: openInvoice }]
        })
      })
    ]);
  },
  tryIt: { label: 'Record a real payment', to: ROUTES.customerReceiptNew },
  doneMessage: 'You have seen how to record a customer payment. Posting it reduces what the customer owes and increases your bank balance.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.customerReceipts), caption: 'Open Customer Receipts from the side menu.' },
    { do: 'click', find: button('New Receipt'), caption: 'Click New Receipt when a customer pays you.' },
    { do: 'choose', find: field('Customer'), value: customers[0].id, caption: 'Choose the customer who paid.' },
    { do: 'choose', find: field('Payment Method'), value: methods[0].id, caption: 'Choose how they paid. The bank or cash account fills in for you.' },
    { do: 'point', find: field('Cash Account'), caption: 'Check that this is the account the money went into.' },
    { do: 'click', find: button('Add Allocation'), caption: 'Click Add Allocation to match the money to an invoice.' },
    { do: 'choose', find: field('Invoice'), value: openInvoice.id, caption: 'Choose the invoice being paid. The amount still owed fills in.' },
    { do: 'point', find: field('Total Amount'), caption: 'The total follows the invoices you matched. If the customer paid less, change the amount.' },
    { do: 'click', find: button('Create Receipt'), caption: 'Click Create Receipt to save it as a draft.' },
    { do: 'click', find: button('Submit for Approval'), caption: 'Send the receipt for approval.' },
    { do: 'click', find: button('Confirm'), caption: 'Confirm to send it.' },
    { do: 'click', find: button('Approve'), caption: 'The approver clicks Approve.' },
    { do: 'click', find: button('Confirm'), caption: 'Confirm the approval.' },
    { do: 'click', find: button('Post Receipt'), needs: PERMISSIONS.customerReceiptPost, caption: 'Click Post Receipt to record the money in your books.' },
    { do: 'click', find: button('Confirm'), caption: 'Confirm to finish.' },
    { do: 'point', find: heading('RCT-0001'), caption: 'The payment is posted and the invoice is cleared.' }
  ]
};
