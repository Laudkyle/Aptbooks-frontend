import { PERMISSIONS } from '../../../app/constants/permissions.js';
import { ROUTES } from '../../../app/constants/routes.js';
import { endpoints } from '../../api/endpoints.js';
import { approvalSteps, finishSteps, operationalRoutes } from '../operationalSample.js';
import { accounts, byId, currency, customers, documentRoutes, get, id, isoDay, methods, now, practice } from '../sampleData.js';
import { button, field, heading, sideLink } from '../tutorialEngine.js';

const { transactions } = endpoints.modules;
const customer = customers[0];
const chairs = [{ description: 'Office chairs', quantity: 4, unitPrice: 250, accountId: accounts.sales.id }];

const invoiceDetail = (state, { number = 'INV-0002', outstanding = 1000 } = {}) => ({
  invoice: {
    ...state, id: id('invoice'), invoice_no: number, customer_id: customer.id, customer_name: customer.name, subtotal: 1000, tax_total: 0,
    total: 1000, outstanding, invoice_date: isoDay(-5), due_date: isoDay(25), currency_code: currency(), created_at: now()
  },
  lines: [{
    id: id('invoice-line'), line_no: 1, description: 'Office chairs', quantity: 4, unit_price: 250, line_total: 1000,
    revenue_account_id: accounts.sales.id, account_code: accounts.sales.code, account_name: accounts.sales.name, taxable_amount: 1000, tax_amount: 0
  }],
  allocations_summary: { paid: 0, outstanding },
  detail_meta: { totals: { subtotal: 1000, tax_total: 0, total: 1000 } }
});

export const quotationTutorial = {
  id: 'quotation-to-sale',
  title: 'Turn a quotation into a sale',
  summary: 'Quote a customer, then carry the quote into a sales order and an invoice without typing it again.',
  permissions: [PERMISSIONS.quotationManage],
  createPractice() {
    return practice([
      ...operationalRoutes('quotations', { key: 'quotation', number: 'QUO-0001' }),
      ...operationalRoutes('salesOrders', { key: 'sales-order', number: 'SO-0001', approval: false }),
      ...documentRoutes({
        paths: transactions.invoices, documentId: id('invoice'), last: 'issue', present: (_, state) => invoiceDetail(state, { number: 'INV-0003' })
      })
    ]);
  },
  tryIt: { label: 'Write a real quotation', to: ROUTES.quotationNew },
  doneMessage: 'You have seen a quotation become a sales order and then an invoice. Each form fills in from the one before it.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.quotations), caption: 'Open Quotations from the side menu.' },
    { do: 'click', find: button('New Quotation'), caption: 'Click New Quotation when a customer asks for a price.' },
    { do: 'choose', find: field('customer'), value: customer.id, caption: 'Choose the customer.' },
    { do: 'type', find: field('Description'), value: 'Office chairs', caption: 'Describe what you are offering.' },
    { do: 'type', find: field('Quantity'), value: 4, caption: 'Enter the quantity.' },
    { do: 'type', find: field('Unit Price'), value: 250, caption: 'Enter the price for one.' },
    { do: 'choose', find: field('Account'), value: accounts.sales.id, caption: 'Choose the income account this sale belongs to.' },
    { do: 'click', find: button('Create Quotation'), caption: 'Click Create Quotation to save it as a draft.' },
    ...approvalSteps({
      what: 'the quotation', final: 'Issue Quotation', needs: PERMISSIONS.quotationIssue, finalCaption: 'Click Issue Quotation. You can now send it to the customer.'
    }),
    { do: 'click', find: button('Create Sales Order'), needs: PERMISSIONS.salesOrderManage, caption: 'When the customer says yes, click Create Sales Order.' },
    { do: 'type', find: field('Due Date'), value: isoDay(14), caption: 'Everything is copied from the quotation. Just add when the order is due.' },
    { do: 'click', find: button('Create Sales Order'), caption: 'Click Create Sales Order to save it.' },
    ...finishSteps({
      final: 'Issue Sales Order', needs: PERMISSIONS.salesOrderIssue, caption: 'Issue the order. If your company approves orders, send it for approval first.', confirmCaption: 'Confirm to issue the order.'
    }),
    { do: 'click', find: button('Create Invoice'), needs: PERMISSIONS.transactionsInvoiceManage, caption: 'When you deliver, click Create Invoice.' },
    { do: 'type', find: field('Due date'), value: isoDay(30), caption: 'The customer and items are filled in again. Set when payment is due.' },
    { do: 'click', find: button('Create invoice'), caption: 'Click Create invoice.' },
    { do: 'point', find: heading('INV-0003'), caption: 'The invoice is ready to submit, approve and issue like any other.' }
  ]
};

export const creditNoteTutorial = {
  id: 'credit-note',
  title: 'Issue a credit note and apply it',
  summary: 'Reduce what a customer owes on an invoice, for example after a pricing mistake.',
  permissions: [PERMISSIONS.creditNoteManage],
  createPractice() {
    const issued = { status: 'issued', workflow_status: 'approved' };
    const { creditNotes, invoices } = transactions;
    let applied = 0;
    const outstanding = () => 1000 - applied;
    return practice([
      get(invoices.list(), () => [invoiceDetail(issued, { outstanding: outstanding() }).invoice]),
      get(invoices.detail(id('invoice')), () => invoiceDetail(issued, { outstanding: outstanding() })),
      get(creditNotes.list(), () => []),
      ...documentRoutes({
        paths: creditNotes, documentId: id('credit-note'), last: 'issue',
        present: (body, state) => ({
          ...state, id: id('credit-note'), credit_note_no: 'CN-0001', customer_id: customer.id, customer_name: customer.name,
          status: applied ? 'applied' : state.status, credit_note_date: body.creditNoteDate, memo: body.memo, subtotal: 250, tax_total: 0, total: 250,
          currency_code: currency(), created_at: now(), balance: { total: 250, applied, remaining: 250 - applied },
          lines: [{ id: id('credit-line'), line_no: 1, description: 'Office chairs', quantity: 1, unit_price: 250, line_total: 250, tax_amount: 0 }],
          applications: applied ? [{ id: id('application'), invoice_id: id('invoice'), invoice_no: 'INV-0002', invoice_total: 1000, amount_applied: 250, applied_at: now() }] : [],
          refund: { available: 0, refunded: 0 }, detail_meta: { totals: { subtotal: 250, tax_total: 0, total: 250 } }
        })
      }),
      { method: 'post', path: creditNotes.apply(id('credit-note')), reply: () => { applied = 250; return { id: id('application') }; } }
    ]);
  },
  tryIt: { label: 'Open my invoices', to: ROUTES.invoices },
  doneMessage: 'You have seen how to credit a customer. Issuing the note changes your books, and applying it lowers the balance on the invoice.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.invoices), caption: 'Open Invoices from the side menu.' },
    { do: 'click', find: button('INV-0002'), caption: 'Open the invoice you need to correct.' },
    { do: 'click', find: button('New Credit Note'), caption: 'Click New Credit Note.' },
    { do: 'point', find: field('Description'), caption: 'The customer and items are copied from the invoice.' },
    { do: 'type', find: field('Quantity'), value: 1, caption: 'Keep only what you are crediting. Here the customer was charged for one chair too many.' },
    { do: 'click', find: button('Create Credit Note'), caption: 'Click Create Credit Note to save it as a draft.' },
    { do: 'click', find: button('Submit for Approval'), caption: 'Send the credit note for approval.' },
    { do: 'click', find: button('Confirm'), caption: 'Confirm to send it.' },
    { do: 'click', find: button('Approve'), caption: 'The approver clicks Approve.' },
    { do: 'click', find: button('Confirm'), caption: 'Confirm the approval.' },
    { do: 'click', find: button('Issue Credit Note'), needs: PERMISSIONS.creditNoteIssue, caption: 'Click Issue Credit Note.' },
    { do: 'click', find: button('Issue Credit Note'), caption: 'Check the amount and issue it.' },
    { do: 'click', find: button('Apply Credit Note'), needs: PERMISSIONS.creditNoteApply, caption: 'Now use it on the invoice. Click Apply Credit Note.' },
    { do: 'point', find: field('Amount to Apply'), caption: 'The invoice and amount are suggested for you. Change them if you need to.' },
    { do: 'click', find: button('Apply to Invoice'), caption: 'Click Apply to Invoice.' },
    { do: 'point', find: heading('CN-0001'), caption: 'The customer now owes less on that invoice.' }
  ]
};

export const voidInvoiceTutorial = {
  id: 'void-invoice',
  title: 'Void an invoice',
  summary: 'Cancel an invoice that should not have been issued, and keep a record of why.',
  permissions: [PERMISSIONS.transactionsInvoiceVoid],
  createPractice() {
    const { invoices } = transactions;
    const flow = documentRoutes({ paths: invoices, documentId: id('invoice'), last: 'issue', startAt: 'issued', present: (_, state) => invoiceDetail(state) });
    return practice([...flow, get(invoices.list(), () => [flow[1].reply().invoice])]);
  },
  tryIt: { label: 'Open my invoices', to: ROUTES.invoices },
  doneMessage: 'You have seen how to void an invoice. The entry in your books is reversed, and the invoice stays in the list so the numbers have no gaps.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.invoices), caption: 'Open Invoices from the side menu.' },
    { do: 'click', find: button('INV-0002'), caption: 'Open the invoice that was issued by mistake.' },
    { do: 'click', find: button('Void'), caption: 'Click Void. Use this only when the whole invoice is wrong. For part of it, use a credit note.' },
    { do: 'type', find: field('Explain why this invoice is being voided...'), value: 'Issued to the wrong customer', caption: 'Say why. This is kept with the invoice.' },
    { do: 'click', find: button('Confirm'), caption: 'Confirm. The entry in your books is reversed.' },
    { do: 'point', find: heading('INV-0002'), caption: 'The invoice is voided and the customer no longer owes it.' }
  ]
};

export const salesReturnTutorial = {
  id: 'sales-return',
  title: 'Record goods a customer returns',
  summary: 'Record a sales return from the order it came from.',
  permissions: [PERMISSIONS.returnManage],
  createPractice() {
    return practice([
      ...operationalRoutes('salesOrders', { key: 'sales-order', number: 'SO-0001', startAt: 'issued', existing: { partnerId: customer.id, dueDate: isoDay(5), lines: chairs } }),
      ...operationalRoutes('returns', { key: 'return', number: 'RET-0001' })
    ]);
  },
  tryIt: { label: 'Open my sales orders', to: ROUTES.salesOrders },
  doneMessage: 'You have seen how to record a sales return. To lower what the customer owes, also issue a credit note on the invoice.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.salesOrders), caption: 'Open Sales Orders from the side menu.' },
    { do: 'click', find: button('SO-0001'), caption: 'Open the order the goods came from.' },
    { do: 'click', find: button('Record Return'), caption: 'Click Record Return.' },
    { do: 'point', find: field('Return Type'), caption: 'The form knows this is a sales return, and the customer and items are filled in.' },
    { do: 'type', find: field('Quantity'), value: 1, caption: 'Change the quantity to what came back.' },
    { do: 'type', find: field('Memo'), value: 'One chair had a broken wheel', caption: 'Note why it was returned.' },
    { do: 'click', find: button('Create Return'), caption: 'Click Create Return to save it as a draft.' },
    ...approvalSteps({ what: 'the return', final: 'Post Return', needs: PERMISSIONS.returnPost, finalCaption: 'Click Post Return to record it in your books.' }),
    { do: 'point', find: heading('Return RET-0001'), caption: 'The return is posted.' }
  ]
};

export const refundCustomerTutorial = {
  id: 'refund-customer',
  title: 'Refund a customer',
  summary: 'Give back money a customer overpaid.',
  permissions: [PERMISSIONS.refundManage],
  createPractice() {
    const { customerReceipts } = transactions;
    const receipt = {
      id: id('receipt'), receipt_no: 'RCT-0004', status: 'posted', workflow_status: 'approved', customer_id: customer.id, customer_name: customer.name,
      receipt_date: isoDay(-3), amount_total: 1200, currency_code: currency(), memo: 'Paid INV-0002, 200 too much', created_at: now(),
      cash_account_id: accounts.bank.id, cash_account_name: accounts.bank.name, cash_account_code: accounts.bank.code, payment_method_name: byId(methods, id('transfer')).name
    };
    const refund = { available: 200, refunded: 0, settlementAccountId: accounts.receivable.id };
    return practice([
      get(customerReceipts.list(), () => [receipt]),
      get(customerReceipts.detail(receipt.id), () => ({
        customerReceipt: receipt, refund,
        allocations: [{ id: id('allocation'), invoice_id: id('invoice'), amount_applied: 1000, invoice: { ...invoiceDetail({ status: 'paid' }).invoice, outstanding: 0 } }]
      })),
      ...operationalRoutes('refunds', { key: 'refund', number: 'RFD-0001' })
    ]);
  },
  tryIt: { label: 'Open my customer receipts', to: ROUTES.customerReceipts },
  doneMessage: 'You have seen how to refund a customer from their receipt. You can start a refund from a credit note in the same way.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.customerReceipts), caption: 'Open Customer Receipts from the side menu.' },
    { do: 'click', find: button('RCT-0004'), caption: 'Open the payment that was too much.' },
    { do: 'point', find: button('Refund Customer'), caption: 'The Refunds box shows how much of this payment can still be given back.' },
    { do: 'click', find: button('Refund Customer'), caption: 'Click Refund Customer.' },
    { do: 'point', find: field('Cash / Bank Account'), caption: 'The customer, the accounts and the amount are filled in. Check the account the money leaves from.' },
    { do: 'point', find: field('Amount Total'), caption: 'Lower the amount if you are giving back only part of it.' },
    { do: 'click', find: button('Create Refund'), caption: 'Click Create Refund to save it as a draft.' },
    ...approvalSteps({ what: 'the refund', final: 'Post Refund', needs: PERMISSIONS.refundPost, finalCaption: 'Click Post Refund once the money has been sent.' }),
    { do: 'point', find: heading('Refund RFD-0001'), caption: 'The refund is posted and the money has left your bank account in the books.' }
  ]
};
