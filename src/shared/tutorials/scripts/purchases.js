import { PERMISSIONS } from '../../../app/constants/permissions.js';
import { ROUTES } from '../../../app/constants/routes.js';
import { endpoints } from '../../api/endpoints.js';
import { accounts, byId, currency, documentRoutes, get, id, isoDay, methods, now, post, practice, put, taxCodes, terms, vendors } from '../sampleData.js';
import { button, field, heading, sideLink, textRow, within } from '../tutorialEngine.js';

const { transactions, business } = endpoints.modules;

export const addVendorTutorial = {
  id: 'add-vendor',
  title: 'Add a vendor',
  summary: 'Save a business you buy from, ready for bills and payments.',
  permissions: [PERMISSIONS.partnersManage],
  createPractice() {
    let vendor = null;
    const { partners } = business;
    return practice([
      post(partners.create, (body) => {
        vendor = { ...body, id: id('vendor-new'), payment_terms_id: body.paymentTermsId, payment_terms_name: byId(terms, body.paymentTermsId)?.name, created_at: now() };
        return { id: vendor.id };
      }),
      put(partners.taxProfile(id('vendor-new')), (body) => body),
      get(partners.detail(id('vendor-new')), () => vendor),
      get(partners.taxProfile(id('vendor-new')), () => ({})),
      get(partners.creditPolicy(id('vendor-new')), () => ({}))
    ]);
  },
  tryIt: { label: 'Add a real vendor', to: ROUTES.businessVendors },
  doneMessage: 'You have seen how to add a vendor. They can now be chosen on bills, orders and payments.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.businessVendors), caption: 'Open Vendors from the side menu.' },
    { do: 'click', find: button('New vendor'), caption: 'Everyone you buy from is listed here. Click New vendor.' },
    { do: 'type', find: field('Business name'), value: 'Prime Paper Ltd', caption: 'Enter the vendor\'s business name.' },
    { do: 'type', find: field('Partner code'), value: 'PRIME', caption: 'Give them a short code.' },
    { do: 'type', find: field('Email'), value: 'sales@example.com', caption: 'Add their email.' },
    { do: 'type', find: field('Phone'), value: '020 000 0000', caption: 'Add a phone number.' },
    { do: 'choose', find: field('Payment terms'), value: terms[0].id, caption: 'Choose how long they give you to pay. New bills use this to set the due date.' },
    { do: 'choose', find: field('Default payable account'), value: accounts.payable.id, caption: 'Choose the account that holds what you owe vendors.' },
    { do: 'click', find: button('Create partner'), caption: 'Click Create partner to save.' },
    { do: 'point', find: heading('Prime Paper Ltd'), caption: 'The vendor is saved and ready to use.' }
  ]
};

const billTotals = { subtotal: 600, tax_total: 90, total: 690 };

export const recordBillTutorial = {
  id: 'record-bill',
  title: 'Record a bill',
  summary: 'Enter a bill from a vendor, get it approved and issue it.',
  permissions: [PERMISSIONS.transactionsBillManage],
  createPractice() {
    return practice([
      get(transactions.bills.list(), () => []),
      ...documentRoutes({
        paths: transactions.bills, documentId: id('bill'), last: 'issue',
        present: (body, state) => ({
          bill: {
            ...billTotals, ...state, id: id('bill'), bill_no: 'BILL-0001', vendor_id: vendors[0].id, vendor_name: vendors[0].name, bill_date: body.billDate,
            due_date: body.dueDate, supplier_reference: 'CS-7781', currency_code: currency(), created_at: now()
          },
          lines: [{
            id: id('line'), line_no: 1, description: 'Printer paper', quantity: 10, unit_price: 60, account_code: accounts.supplies.code,
            account_name: accounts.supplies.name, tax_code_code: taxCodes[0].code, taxable_amount: 600, tax_amount: 90, taxes: [{ tax_rate: 15 }]
          }],
          allocations_summary: { paid: 0, outstanding: 690 },
          detail_meta: { totals: billTotals }
        })
      })
    ]);
  },
  tryIt: { label: 'Record a real bill', to: ROUTES.billNew },
  doneMessage: 'You have seen how to record a bill. Once it is issued, it is in your books as money you owe.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.bills), caption: 'Open Bills from the side menu.' },
    { do: 'click', find: button('New Bill'), caption: 'Click New Bill when a vendor sends you a bill.' },
    { do: 'choose', find: field('Vendor'), value: vendors[0].id, caption: 'Choose the vendor who sent it.' },
    { do: 'type', find: field('Supplier reference'), value: 'CS-7781', caption: 'Enter the number printed on their bill, so you can find it later.' },
    { do: 'type', find: field('Description'), value: 'Printer paper', caption: 'Say what you bought.' },
    { do: 'choose', find: field('Expense account'), value: accounts.supplies.id, caption: 'Choose the account for this kind of cost.' },
    { do: 'choose', find: field('Tax code'), value: taxCodes[0].id, caption: 'If the bill has tax on it, choose the tax code.' },
    { do: 'type', find: field('Quantity'), value: 10, caption: 'Enter the quantity.' },
    { do: 'type', find: field('Unit price'), value: 60, caption: 'Enter the price of one.' },
    { do: 'point', find: textRow('Expected payable'), caption: 'This total should match the paper bill. Check it before you save.' },
    { do: 'click', find: button('Create bill'), caption: 'Click Create bill to save it as a draft.' },
    { do: 'click', find: button('Submit for Approval'), caption: 'Send the bill for approval.' },
    { do: 'click', find: button('Confirm'), caption: 'Confirm to send it.' },
    { do: 'click', find: button('Approve'), caption: 'The approver checks it and clicks Approve.' },
    { do: 'click', find: button('Confirm'), caption: 'Confirm the approval.' },
    { do: 'click', find: button('Issue Bill'), needs: PERMISSIONS.transactionsBillIssue, caption: 'Click Issue Bill to put it in your books.' },
    { do: 'click', find: button('Confirm'), caption: 'Confirm to put it in your books.' },
    { do: 'point', find: heading('BILL-0001'), caption: 'The bill is recorded. It now waits to be paid.' }
  ]
};

const openBill = {
  id: id('bill-open'), bill_no: 'BILL-0001', vendor_id: vendors[0].id, vendor_name: vendors[0].name, status: 'issued', total: 690, outstanding: 690,
  bill_date: isoDay(-12), due_date: isoDay(18), currency_code: 'GHS'
};

export const payVendorTutorial = {
  id: 'pay-vendor',
  title: 'Pay a vendor',
  summary: 'Record a payment to a vendor and clear their bill.',
  permissions: [PERMISSIONS.vendorPaymentManage],
  createPractice() {
    return practice([
      get(transactions.bills.list(), () => [openBill]),
      get(transactions.vendorPayments.list(), () => []),
      ...documentRoutes({
        paths: transactions.vendorPayments, documentId: id('payment'), last: 'post',
        present: (body, state) => ({
          vendorPayment: {
            ...state, id: id('payment'), payment_no: 'PAY-0001', vendor_id: vendors[0].id, vendor_name: vendors[0].name, payment_date: body.paymentDate,
            amount_total: 690, currency_code: currency(), cash_account_name: accounts.bank.name, cash_account_code: accounts.bank.code,
            payment_method_name: methods[0].name, created_at: now()
          },
          allocations: [{ id: id('allocation'), bill_id: openBill.id, amount_applied: 690, bill: openBill }]
        })
      })
    ]);
  },
  tryIt: { label: 'Record a real payment', to: ROUTES.vendorPaymentNew },
  doneMessage: 'You have seen how to pay a vendor. Posting the payment clears the bill and reduces your bank balance.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.vendorPayments), caption: 'Open Payments from the side menu.' },
    { do: 'click', find: button('New Payment'), caption: 'Click New Payment.' },
    { do: 'choose', find: within('Payment Information', field('Vendor')), value: vendors[0].id, caption: 'Choose the vendor you are paying.' },
    { do: 'choose', find: field('Payment Method'), value: methods[0].id, caption: 'Choose how you are paying.' },
    { do: 'choose', find: field('Cash/Bank Account'), value: accounts.bank.id, caption: 'Choose the account the money leaves from.' },
    { do: 'click', find: button('Add Bill'), caption: 'Click Add Bill to choose what you are paying for.' },
    { do: 'choose', find: field('Bill'), value: openBill.id, caption: 'Choose the bill. The amount still owed fills in.' },
    { do: 'point', find: field('Payment Amount'), caption: 'Check the amount you are paying.' },
    { do: 'click', find: button('Save Payment'), caption: 'Click Save Payment to keep it as a draft.' },
    { do: 'click', find: button('Submit for Approval'), caption: 'Send the payment for approval.' },
    { do: 'click', find: button('Confirm'), caption: 'Confirm to send it.' },
    { do: 'click', find: button('Approve'), caption: 'The approver clicks Approve.' },
    { do: 'click', find: button('Confirm'), caption: 'Confirm the approval.' },
    { do: 'click', find: button('Post Payment'), needs: PERMISSIONS.vendorPaymentPost, caption: 'Click Post Payment to record it in your books.' },
    { do: 'click', find: button('Confirm'), caption: 'Confirm to put it in your books.' },
    { do: 'point', find: heading('PAY-0001'), caption: 'The payment is posted and the bill is cleared.' }
  ]
};

export const recordExpenseTutorial = {
  id: 'record-expense',
  title: 'Record an expense',
  summary: 'Record a cost you paid straight away, such as transport or supplies.',
  permissions: [PERMISSIONS.expenseManage],
  createPractice() {
    return practice([
      get(transactions.expenses.list(), () => []),
      ...documentRoutes({
        paths: transactions.expenses, documentId: id('expense'), last: 'post',
        present: (body, state) => ({
          header: {
            ...state, id: id('expense'), document_no: 'EXP-0001', document_date: isoDay(), amount_total: 85, currency_code: currency(),
            memo: 'Taxi to the bank', created_at: now(), primary_account_name: accounts.cash.name, primary_account_code: accounts.cash.code
          },
          lines: [{ id: id('line'), line_no: 1, description: 'Taxi to the bank', quantity: 1, unit_price: 85, line_total: 85, account_code: accounts.travel.code, account_name: accounts.travel.name }],
          detail_meta: { workflow: { ...state }, totals: { subtotal: 85, tax_total: 0, total: 85 }, timeline: [] }
        })
      })
    ]);
  },
  tryIt: { label: 'Record a real expense', to: ROUTES.expenseNew },
  doneMessage: 'You have seen how to record an expense. Use this for costs you have already paid, and Bills for costs you will pay later.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.expenses), caption: 'Open Expenses from the side menu.' },
    { do: 'click', find: button('New Expense'), caption: 'Click New Expense.' },
    { do: 'choose', find: field('Primary Account'), value: accounts.cash.id, caption: 'Choose the account you paid from.' },
    { do: 'type', find: field('Memo'), value: 'Taxi to the bank', caption: 'Write a short note about the cost.' },
    { do: 'type', find: field('Description'), value: 'Taxi to the bank', caption: 'Describe the item on the line.' },
    { do: 'type', find: field('Quantity'), value: 1, caption: 'Enter the quantity.' },
    { do: 'type', find: field('Unit Price'), value: 85, caption: 'Enter what it cost.' },
    { do: 'choose', find: field('Account'), value: accounts.travel.id, caption: 'Choose the account for this kind of cost.' },
    { do: 'click', find: button('Create Expense'), caption: 'Click Create Expense to save it as a draft.' },
    { do: 'click', find: button('Submit for Approval'), caption: 'Send the expense for approval.' },
    { do: 'click', find: button('Confirm'), caption: 'Confirm to send it.' },
    { do: 'click', find: button('Approve'), caption: 'The approver clicks Approve.' },
    { do: 'click', find: button('Confirm'), caption: 'Confirm the approval.' },
    { do: 'click', find: button('Post Expense'), needs: PERMISSIONS.expensePost, caption: 'Click Post Expense to record it in your books.' },
    { do: 'click', find: button('Confirm'), caption: 'Confirm to put it in your books.' },
    { do: 'point', find: heading('Expense EXP-0001'), caption: 'The expense is posted.' }
  ]
};
