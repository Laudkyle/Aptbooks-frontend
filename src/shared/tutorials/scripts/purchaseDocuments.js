import { PERMISSIONS } from '../../../app/constants/permissions.js';
import { ROUTES } from '../../../app/constants/routes.js';
import { endpoints } from '../../api/endpoints.js';
import { approvalSteps, finishSteps, operationalRoutes } from '../operationalSample.js';
import { accounts, currency, documentRoutes, get, id, isoDay, now, practice, vendors } from '../sampleData.js';
import { button, field, heading, sideLink } from '../tutorialEngine.js';

const { transactions } = endpoints.modules;
const vendor = vendors[0];
const paper = (quantity = 10) => [{ description: 'Boxes of printer paper', quantity, unitPrice: 60, accountId: accounts.supplies.id }];

const billDetail = (state, { number = 'BILL-0002', outstanding = 600 } = {}) => ({
  bill: {
    ...state, id: id('bill'), bill_no: number, vendor_id: vendor.id, vendor_name: vendor.name, subtotal: 600, tax_total: 0, total: 600, outstanding,
    bill_date: isoDay(-5), due_date: isoDay(25), currency_code: currency(), created_at: now()
  },
  lines: [{
    id: id('bill-line'), line_no: 1, description: 'Boxes of printer paper', quantity: 10, unit_price: 60, line_total: 600, expense_account_id: accounts.supplies.id,
    account_code: accounts.supplies.code, account_name: accounts.supplies.name, taxable_amount: 600, tax_amount: 0
  }],
  allocations_summary: { paid: 0, outstanding },
  detail_meta: { totals: { subtotal: 600, tax_total: 0, total: 600 } }
});

export const orderGoodsTutorial = {
  id: 'order-goods',
  title: 'Order goods from a vendor',
  summary: 'Ask for goods with a purchase requisition, then turn it into a purchase order.',
  permissions: [PERMISSIONS.purchaseRequisitionManage],
  createPractice() {
    return practice([
      ...operationalRoutes('purchaseRequisitions', { key: 'requisition', number: 'PR-0001' }),
      ...operationalRoutes('purchaseOrders', { key: 'purchase-order', number: 'PO-0001', approval: false })
    ]);
  },
  tryIt: { label: 'Make a real requisition', to: ROUTES.purchaseRequisitionNew },
  doneMessage: 'You have seen how to ask for goods and order them. When they arrive, open the order and click Receive Goods.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.purchaseRequisitions), caption: 'Open Purchase Requisitions from the side menu.' },
    { do: 'click', find: button('New Purchase Requisition'), caption: 'Click New Purchase Requisition to ask for something your team needs.' },
    { do: 'type', find: field('Memo'), value: 'Printer paper for the office', caption: 'Say what it is for.' },
    { do: 'type', find: field('Description'), value: 'Boxes of printer paper', caption: 'Describe the item.' },
    { do: 'type', find: field('Quantity'), value: 10, caption: 'Enter how many you need.' },
    { do: 'type', find: field('Unit Price'), value: 60, caption: 'Enter the price you expect for one.' },
    { do: 'choose', find: field('Account'), value: accounts.supplies.id, caption: 'Choose the account the cost belongs to.' },
    { do: 'click', find: button('Create Purchase Requisition'), caption: 'Click Create Purchase Requisition.' },
    ...approvalSteps({ what: 'the request', final: 'Issue Requisition', needs: PERMISSIONS.purchaseRequisitionIssue, finalCaption: 'Click Issue Requisition so it can be ordered.' }),
    { do: 'click', find: button('Create Purchase Order'), needs: PERMISSIONS.purchaseOrderManage, caption: 'The buyer clicks Create Purchase Order.' },
    { do: 'choose', find: field('vendor'), value: vendor.id, caption: 'The items are copied over. Choose the vendor to buy from.' },
    { do: 'type', find: field('Due Date'), value: isoDay(7), caption: 'Set when you need the goods.' },
    { do: 'click', find: button('Create Purchase Order'), caption: 'Click Create Purchase Order to save it.' },
    ...finishSteps({
      final: 'Issue Purchase Order', needs: PERMISSIONS.purchaseOrderIssue, caption: 'Issue the order. If your company approves orders, send it for approval first.', confirmCaption: 'Confirm to issue the order.'
    }),
    { do: 'point', find: heading('Purchase Order PO-0001'), caption: 'The order is issued and ready to send to the vendor.' }
  ]
};

export const receiveGoodsTutorial = {
  id: 'receive-goods',
  title: 'Receive goods and create the bill',
  summary: 'Record what arrived against a purchase order, then make the vendor\'s bill from it.',
  permissions: [PERMISSIONS.goodsReceiptManage],
  createPractice() {
    return practice([
      ...operationalRoutes('purchaseOrders', { key: 'purchase-order', number: 'PO-0001', startAt: 'issued', existing: { partnerId: vendor.id, dueDate: isoDay(2), lines: paper() } }),
      ...operationalRoutes('goodsReceipts', { key: 'goods-receipt', number: 'GR-0001' }),
      ...documentRoutes({ paths: transactions.bills, documentId: id('bill'), last: 'issue', present: (_, state) => billDetail(state, { number: 'BILL-0003' }) })
    ]);
  },
  tryIt: { label: 'Open my purchase orders', to: ROUTES.purchaseOrders },
  doneMessage: 'You have seen how to receive goods and bill them. The bill clears the receipt, so the cost is recorded only once.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.purchaseOrders), caption: 'Open Purchase Orders from the side menu.' },
    { do: 'click', find: button('PO-0001'), caption: 'Open the order that has arrived.' },
    { do: 'click', find: button('Receive Goods'), caption: 'Click Receive Goods.' },
    { do: 'choose', find: field('Primary Account'), value: accounts.payable.id, caption: 'Choose the account that holds goods received but not yet billed.' },
    { do: 'point', find: field('Quantity'), caption: 'Check the quantity. If less arrived than you ordered, change it here.' },
    { do: 'click', find: button('Create Goods Receipt'), caption: 'Click Create Goods Receipt.' },
    ...approvalSteps({ what: 'the receipt', final: 'Post Goods Receipt', needs: PERMISSIONS.goodsReceiptPost, finalCaption: 'Click Post Goods Receipt to record the goods.' }),
    { do: 'click', find: button('Create Bill'), needs: PERMISSIONS.transactionsBillManage, caption: 'When the vendor\'s bill comes, click Create Bill.' },
    { do: 'type', find: field('Due date'), value: isoDay(30), caption: 'The vendor and items are filled in. Set when you have to pay.' },
    { do: 'click', find: button('Create bill'), caption: 'Click Create bill.' },
    { do: 'point', find: heading('BILL-0003'), caption: 'The bill is ready to submit, approve and issue.' }
  ]
};

export const debitNoteTutorial = {
  id: 'debit-note',
  title: 'Issue a debit note and apply it',
  summary: 'Reduce what you owe a vendor, for example when they charged too much.',
  permissions: [PERMISSIONS.debitNoteManage],
  createPractice() {
    const issued = { status: 'issued', workflow_status: 'approved' };
    const { bills, debitNotes } = transactions;
    let applied = 0;
    const outstanding = () => 600 - applied;
    return practice([
      get(bills.list(), () => [billDetail(issued, { outstanding: outstanding() }).bill]),
      get(bills.detail(id('bill')), () => billDetail(issued, { outstanding: outstanding() })),
      get(debitNotes.list(), () => []),
      ...documentRoutes({
        paths: debitNotes, documentId: id('debit-note'), last: 'issue',
        present: (body, state) => ({
          ...state, id: id('debit-note'), debit_note_no: 'DN-0001', vendor_id: vendor.id, vendor_name: vendor.name, status: applied ? 'applied' : state.status,
          debit_note_date: body.debitNoteDate, memo: body.memo, subtotal: 120, tax_total: 0, total: 120, currency_code: currency(), created_at: now(),
          balance: { total: 120, applied, remaining: 120 - applied },
          lines: [{ id: id('debit-line'), line_no: 1, description: 'Boxes of printer paper', quantity: 2, unit_price: 60, line_total: 120, tax_amount: 0 }],
          applications: applied ? [{ id: id('application'), bill_id: id('bill'), bill_no: 'BILL-0002', bill_total: 600, amount_applied: 120, applied_at: now() }] : [],
          refund: { available: 0, refunded: 0 }, detail_meta: { totals: { subtotal: 120, tax_total: 0, total: 120 } }
        })
      }),
      { method: 'post', path: debitNotes.apply(id('debit-note')), reply: () => { applied = 120; return { id: id('application') }; } }
    ]);
  },
  tryIt: { label: 'Open my bills', to: ROUTES.bills },
  doneMessage: 'You have seen how to record a vendor credit. Issuing the note changes your books, and applying it lowers what you owe on the bill.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.bills), caption: 'Open Bills from the side menu.' },
    { do: 'click', find: button('BILL-0002'), caption: 'Open the bill that is too high.' },
    { do: 'click', find: button('New Debit Note'), caption: 'Click New Debit Note.' },
    { do: 'point', find: field('Description'), caption: 'The vendor and items are copied from the bill.' },
    { do: 'type', find: field('Quantity'), value: 2, caption: 'Keep only what the vendor owes you. Here two boxes were missing.' },
    { do: 'click', find: button('Create Debit Note'), caption: 'Click Create Debit Note to save it as a draft.' },
    { do: 'click', find: button('Submit for Approval'), caption: 'Send the debit note for approval.' },
    { do: 'click', find: button('Confirm'), caption: 'Confirm to send it.' },
    { do: 'click', find: button('Approve'), caption: 'The approver clicks Approve.' },
    { do: 'click', find: button('Confirm'), caption: 'Confirm the approval.' },
    { do: 'click', find: button('Issue Debit Note'), needs: PERMISSIONS.debitNoteIssue, caption: 'Click Issue Debit Note.' },
    { do: 'click', find: button('Issue Debit Note'), caption: 'Check the amount and issue it.' },
    { do: 'click', find: button('Apply Debit Note'), needs: PERMISSIONS.debitNoteApply, caption: 'Now use it on the bill. Click Apply Debit Note.' },
    { do: 'point', find: field('Amount to Apply'), caption: 'The bill and amount are suggested for you. Change them if you need to.' },
    { do: 'click', find: button('Apply to Bill'), caption: 'Click Apply to Bill.' },
    { do: 'point', find: heading('DN-0001'), caption: 'You now owe the vendor less on that bill.' }
  ]
};

export const returnGoodsTutorial = {
  id: 'return-goods',
  title: 'Return goods and record the refund',
  summary: 'Send goods back to a vendor and record the money they give you.',
  permissions: [PERMISSIONS.returnManage],
  createPractice() {
    return practice([
      ...operationalRoutes('purchaseOrders', { key: 'purchase-order', number: 'PO-0001', startAt: 'issued', existing: { partnerId: vendor.id, dueDate: isoDay(-2), lines: paper() } }),
      ...operationalRoutes('returns', { key: 'return', number: 'RET-0001' }),
      ...operationalRoutes('refunds', { key: 'refund', number: 'RFD-0001', approval: false })
    ]);
  },
  tryIt: { label: 'Open my purchase orders', to: ROUTES.purchaseOrders },
  doneMessage: 'You have seen how to return goods and record the vendor\'s refund. If you have not paid yet, use a debit note on the bill instead of a refund.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.purchaseOrders), caption: 'Open Purchase Orders from the side menu.' },
    { do: 'click', find: button('PO-0001'), caption: 'Open the order the goods came from.' },
    { do: 'click', find: button('Record Return'), caption: 'Click Record Return.' },
    { do: 'type', find: field('Quantity'), value: 2, caption: 'The vendor and items are filled in. Change the quantity to what you are sending back.' },
    { do: 'click', find: button('Create Return'), caption: 'Click Create Return.' },
    ...approvalSteps({ what: 'the return', final: 'Post Return', needs: PERMISSIONS.returnPost, finalCaption: 'Click Post Return to record it in your books.' }),
    { do: 'click', find: sideLink(ROUTES.refunds), needs: PERMISSIONS.refundManage, caption: 'When the vendor pays you back, open Refunds.' },
    { do: 'click', find: button('New Refund'), caption: 'Click New Refund.' },
    { do: 'choose', find: field('Refund Type'), value: 'vendor_refund', caption: 'Choose Vendor Refund, because the money is coming to you.' },
    { do: 'choose', find: field('vendor'), value: vendor.id, caption: 'Choose the vendor.' },
    { do: 'choose', find: field('Cash / Bank Account'), value: accounts.bank.id, caption: 'Choose the account the money came into.' },
    { do: 'choose', find: field('Primary Account'), value: accounts.payable.id, caption: 'Choose the account that holds what you owe vendors.' },
    { do: 'type', find: field('Amount Total'), value: 120, caption: 'Enter what they paid back.' },
    { do: 'click', find: button('Create Refund'), caption: 'Click Create Refund.' },
    ...finishSteps({ final: 'Post Refund', needs: PERMISSIONS.refundPost, caption: 'Post it to put the money in your books.', confirmCaption: 'Confirm to post the refund.' }),
    { do: 'point', find: heading('Refund RFD-0001'), caption: 'The refund is posted to your bank account.' }
  ]
};

export const pettyCashTutorial = {
  id: 'petty-cash',
  title: 'Use petty cash',
  summary: 'Record a small cost paid from the cash box.',
  permissions: [PERMISSIONS.pettyCashManage],
  createPractice: () => practice(operationalRoutes('pettyCash', { key: 'petty-cash', number: 'PCV-0001' })),
  tryIt: { label: 'Record a real voucher', to: ROUTES.pettyCashNew },
  doneMessage: 'You have seen how to record a petty cash voucher. Keep the paper receipt with the voucher number on it.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.pettyCash), caption: 'Open Petty Cash from the side menu.' },
    { do: 'click', find: button('New Petty Cash Voucher'), caption: 'Click New Petty Cash Voucher.' },
    { do: 'choose', find: field('Cash / Bank Account'), value: accounts.cash.id, caption: 'Choose the cash box the money came from.' },
    { do: 'type', find: field('Memo'), value: 'Tea and water for visitors', caption: 'Say what the money was for.' },
    { do: 'type', find: field('Description'), value: 'Tea and water', caption: 'Describe the item.' },
    { do: 'type', find: field('Unit Price'), value: 45, caption: 'Enter what it cost.' },
    { do: 'choose', find: field('Account'), value: accounts.supplies.id, caption: 'Choose the account for this kind of cost.' },
    { do: 'click', find: button('Create Petty Cash Voucher'), caption: 'Click Create Petty Cash Voucher.' },
    ...approvalSteps({ what: 'the voucher', final: 'Post Petty Cash', needs: PERMISSIONS.pettyCashPost, finalCaption: 'Click Post Petty Cash to take it out of the cash box in your books.' }),
    { do: 'point', find: heading('Petty Cash Voucher PCV-0001'), caption: 'The voucher is posted.' }
  ]
};

export const advanceTutorial = {
  id: 'record-advance',
  title: 'Give or receive an advance',
  summary: 'Record money paid before the bill, invoice or trip it is for.',
  permissions: [PERMISSIONS.advanceManage],
  createPractice() {
    return practice([
      get(transactions.advances.employeeOptions, () => [{ id: id('employee'), employee_no: 'EMP-001', first_name: 'Ama', last_name: 'Mensah' }]),
      ...operationalRoutes('advances', { key: 'advance', number: 'ADV-0001' })
    ]);
  },
  tryIt: { label: 'Record a real advance', to: ROUTES.advanceNew },
  doneMessage: 'You have seen how to record an advance to a vendor. Choose Customer for money a customer pays you early, or Staff for money you give an employee.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.advances), caption: 'Open Advances from the side menu.' },
    { do: 'click', find: button('New Advance'), caption: 'Click New Advance.' },
    { do: 'choose', find: field('Advance Type'), value: 'vendor', caption: 'Choose who the advance is with. Here you are paying a vendor early.' },
    { do: 'choose', find: field('vendor'), value: vendor.id, caption: 'Choose the vendor.' },
    { do: 'choose', find: field('Cash / Bank Account'), value: accounts.bank.id, caption: 'Choose the account the money leaves from.' },
    { do: 'choose', find: field('Primary Account'), value: accounts.payable.id, caption: 'Choose the account that keeps track of the advance.' },
    { do: 'type', find: field('Amount Total'), value: 300, caption: 'Enter the amount.' },
    { do: 'type', find: field('Memo'), value: 'Deposit for new shelves', caption: 'Say what it is for.' },
    { do: 'click', find: button('Create Advance'), caption: 'Click Create Advance.' },
    ...approvalSteps({ what: 'the advance', final: 'Post Advance', needs: PERMISSIONS.advancePost, finalCaption: 'Click Post Advance to record the payment.' }),
    { do: 'point', find: heading('Advance ADV-0001'), caption: 'The advance is posted.' }
  ]
};
