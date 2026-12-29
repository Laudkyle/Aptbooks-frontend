import { PERMISSIONS } from '../../../app/constants/permissions.js';
import { ROUTES } from '../../../app/constants/routes.js';
import { accounts, bankAccounts, byId, accountList, currency, get, id, isoDay, now, post, practice, put } from '../sampleData.js';
import { button, field, heading, inRow, pageLink, row, sideLink, textOf } from '../tutorialEngine.js';

const BASE = '/modules/banking/treasury';
const [bank, savings] = bankAccounts;
const openTreasury = { do: 'click', find: sideLink(ROUTES.treasury), caption: 'Open Treasury from the side menu.' };
const mayManage = [PERMISSIONS.bankingTreasuryRead, PERMISSIONS.bankingTreasuryManage];

/** Routes for a payment run or transfer: list, open, and each step in its life. */
function instruction(path, key, present, moves) {
  let record = null;
  const move = (status) => () => { record = { ...record, status }; return record; };
  return {
    current: () => record,
    routes: [
      get(path, () => (record ? [record] : [])),
      get(`${path}/${id(key)}`, () => record),
      post(path, (body) => { record = { ...present(body), id: id(key), status: 'draft', created_at: now() }; return record; }),
      ...Object.entries(moves).map(([step, status]) => post(`${path}/${id(key)}/${step}`, move(status)))
    ],
    change: (patch) => { record = { ...record, ...patch }; return record; }
  };
}

export const bankTransferTutorial = {
  id: 'bank-transfer',
  title: 'Transfer money between accounts',
  summary: 'Move money from one of your bank accounts to another.',
  page: ROUTES.bankTransfers,
  permissions: mayManage,
  createPractice() {
    const flow = instruction(`${BASE}/bank-transfers`, 'transfer', (body) => ({
      code: 'BT-0001', transfer_date: body.transferDate, amount: body.amount, fee_amount: 0, memo: body.memo, source_currency_code: currency(),
      from_bank_account_code: bank.code, from_bank_account_name: bank.name, to_bank_account_code: savings.code, to_bank_account_name: savings.name
    }), { submit: 'submitted', approve: 'approved', post: 'posted' });
    return practice(flow.routes);
  },
  tryIt: { label: 'Record a real transfer', to: ROUTES.bankTransfers },
  doneMessage: 'You have seen how to move money between your accounts. Make the transfer at your bank as well: the app records it but does not send the money.',
  steps: [
    openTreasury,
    { do: 'click', find: pageLink(ROUTES.bankTransfers), caption: 'Choose Transfers.' },
    { do: 'click', find: button('New transfer'), caption: 'Click New transfer.' },
    { do: 'choose', find: field('From bank account'), value: bank.id, caption: 'Choose the account the money leaves.' },
    { do: 'choose', find: field('To bank account'), value: savings.id, caption: 'Choose the account it goes to.' },
    { do: 'type', find: field('Transfer date'), value: isoDay(), caption: 'Set the date.' },
    { do: 'type', find: field('Amount (GHS)'), value: 5000, caption: 'Enter the amount.' },
    { do: 'type', find: field('Memo'), value: 'Monthly savings', caption: 'Say what it is for.' },
    { do: 'click', find: button('Create draft'), caption: 'Click Create draft.' },
    { do: 'click', find: inRow('BT-0001', button('Submit')), caption: 'Send it for approval.' },
    { do: 'click', find: inRow('BT-0001', button('Approve')), needs: PERMISSIONS.bankingTreasuryApprove, caption: 'Someone else approves it.' },
    { do: 'click', find: inRow('BT-0001', button('Post')), needs: PERMISSIONS.bankingTreasuryExecute, caption: 'Click Post to record it in your books.' },
    { do: 'point', find: row('BT-0001'), caption: 'The transfer is posted and both balances have changed.' }
  ]
};

export const paymentRunTutorial = {
  id: 'payment-run',
  title: 'Pay many bills in one payment run',
  summary: 'List everyone you are paying, get it approved once and record it all together.',
  page: ROUTES.paymentRuns,
  permissions: mayManage,
  createPractice() {
    let lines = [];
    const path = `${BASE}/payment-runs`;
    const flow = instruction(path, 'payment-run', (body) => ({
      code: 'PRUN-0001', execution_date: body.executionDate, memo: body.memo, currency_code: currency(), bank_account_id: bank.id, bank_account_code: bank.code,
      bank_account_name: bank.name, total_amount: 0, line_count: 0, lines: []
    }), { submit: 'submitted', approve: 'approved', execute: 'executed' });
    return practice([
      ...flow.routes,
      post(`${path}/${id('payment-run')}/lines`, ({ lines: [line] }) => {
        const account = byId(accountList, line.offsetAccountId);
        lines = [...lines, {
          id: id(`run-line-${lines.length}`), line_no: lines.length + 1, payee_name: line.payeeName, description: line.description, amount: line.amount,
          offset_account_code: account.code, offset_account_name: account.name
        }];
        return flow.change({ lines, line_count: lines.length, total_amount: lines.reduce((sum, entry) => sum + Number(entry.amount), 0) });
      })
    ]);
  },
  tryIt: { label: 'Start a real payment run', to: ROUTES.paymentRuns },
  doneMessage: 'You have seen how to make a payment run. Make the payments at your bank as well: the app records them but does not send the money.',
  steps: [
    openTreasury,
    { do: 'click', find: pageLink(ROUTES.paymentRuns), caption: 'Choose Payments.' },
    { do: 'click', find: button('New payment run'), caption: 'Click New payment run.' },
    { do: 'choose', find: field('Bank account'), value: bank.id, caption: 'Choose the account you are paying from.' },
    { do: 'type', find: field('Execution date'), value: isoDay(), caption: 'Set the payment date.' },
    { do: 'type', find: field('Memo'), value: 'Friday payments', caption: 'Name the run.' },
    { do: 'click', find: button('Create'), caption: 'Click Create.' },
    { do: 'click', find: button('PRUN-0001'), caption: 'Open the run to add the payments.' },
    { do: 'type', find: field('Payee name'), value: 'City Supplies', caption: 'Enter who you are paying.' },
    { do: 'choose', find: field('Offset account'), value: accounts.payable.id, caption: 'Choose the account the payment clears.' },
    { do: 'type', find: field('Amount'), value: 690, caption: 'Enter the amount.' },
    { do: 'click', find: button('Add line'), caption: 'Click Add line. Do the same for everyone else you are paying.' },
    { do: 'click', find: button('Submit'), caption: 'When the list is complete, click Submit.' },
    { do: 'click', find: button('Approve'), needs: PERMISSIONS.bankingTreasuryApprove, caption: 'Someone else checks the list and clicks Approve.' },
    { do: 'click', find: button('Execute'), needs: PERMISSIONS.bankingTreasuryExecute, caption: 'Click Execute to record all the payments in your books.' },
    { do: 'point', find: heading('Payment Run PRUN-0001'), caption: 'The run is finished.' }
  ]
};

export const approvalBatchTutorial = {
  id: 'approval-batch',
  title: 'Approve payments in a batch',
  summary: 'Put several payment runs and transfers together and approve them in one go.',
  page: ROUTES.paymentApprovalBatches,
  permissions: mayManage,
  createPractice() {
    const path = `${BASE}/approval-batches`;
    let items = [];
    const flow = instruction(path, 'batch', (body) => ({ batch_no: 'PAB-0001', name: body.name, scheduled_date: body.scheduledDate, item_count: 0, items: [] }), { submit: 'submitted', approve: 'approved' });
    const run = { id: id('payment-run'), code: 'PRUN-0001', memo: 'Friday payments', status: 'submitted' };
    const transfer = { id: id('transfer'), code: 'BT-0001', memo: 'Monthly savings', status: 'submitted' };
    return practice([
      ...flow.routes,
      get(`${BASE}/payment-runs`, () => [run]),
      get(`${BASE}/bank-transfers`, () => [transfer]),
      post(`${path}/${id('batch')}/items`, ({ items: [added] }) => {
        const source = added.itemType === 'payment_run' ? run : transfer;
        items = [...items, { id: id(`item-${items.length}`), item_type: added.itemType, item_id: source.id, item_code: source.code, item_memo: source.memo }];
        return flow.change({ items, item_count: items.length });
      })
    ]);
  },
  tryIt: { label: 'Make a real batch', to: ROUTES.paymentApprovalBatches },
  doneMessage: 'You have seen how to approve payments together. Each run and transfer can now be recorded in your books.',
  steps: [
    openTreasury,
    { do: 'click', find: pageLink(ROUTES.paymentApprovalBatches), caption: 'Choose Approvals.' },
    { do: 'click', find: button('New batch'), caption: 'Click New batch.' },
    { do: 'type', find: field('Batch name'), value: 'Friday approvals', caption: 'Name the batch.' },
    { do: 'type', find: field('Scheduled date'), value: isoDay(), caption: 'Set the date.' },
    { do: 'click', find: button('Create'), caption: 'Click Create.' },
    { do: 'click', find: button('PAB-0001'), caption: 'Open the batch.' },
    { do: 'choose', find: field('Source item'), value: id('payment-run'), caption: 'Choose a payment run that is waiting for approval.' },
    { do: 'click', find: button('Add to batch'), caption: 'Click Add to batch.' },
    { do: 'choose', find: field('Item type'), value: 'bank_transfer', caption: 'You can add bank transfers too.' },
    { do: 'choose', find: field('Source item'), value: id('transfer'), caption: 'Choose the transfer.' },
    { do: 'click', find: button('Add to batch'), caption: 'Add it as well.' },
    { do: 'click', find: button('Submit'), caption: 'Click Submit to send the batch to the approver.' },
    { do: 'click', find: button('Approve'), needs: PERMISSIONS.bankingTreasuryApprove, caption: 'The approver checks the list and approves everything at once.' },
    { do: 'point', find: row('PRUN-0001'), caption: 'Everything in the batch is approved.' }
  ]
};

export const chequesTutorial = {
  id: 'manage-cheques',
  title: 'Manage cheques',
  summary: 'Record a cheque you write and mark it when the bank pays it.',
  page: ROUTES.cheques,
  permissions: [...mayManage, PERMISSIONS.bankingTreasuryExecute],
  createPractice() {
    let cheque = null;
    const path = `${BASE}/cheques`;
    const change = (patch) => { cheque = { ...cheque, ...patch }; return cheque; };
    return practice([
      get(path, () => (cheque ? [cheque] : [])),
      post(path, (body) => {
        cheque = { id: id('cheque'), bank_account_id: bank.id, bank_account_code: bank.code, cheque_no: body.chequeNo, payee_name: body.payeeName, amount: body.amount, currency_code: currency(), status: 'available' };
        return cheque;
      }),
      post(`${path}/${id('cheque')}/issue`, (body) => change({ status: 'issued', amount: body.amount, issue_date: body.issueDate })),
      post(`${path}/${id('cheque')}/clear`, () => change({ status: 'cleared' }))
    ]);
  },
  tryIt: { label: 'Record a real cheque', to: ROUTES.cheques },
  doneMessage: 'You have seen a cheque from start to finish. If the bank refuses it, click Bounce. If you cancel it, click Void. Both reverse the entry in your books.',
  steps: [
    openTreasury,
    { do: 'click', find: pageLink(ROUTES.cheques), caption: 'Choose Cheques.' },
    { do: 'click', find: button('New cheque leaf'), caption: 'Click New cheque leaf.' },
    { do: 'choose', find: field('Bank account'), value: bank.id, caption: 'Choose the bank account the cheque book belongs to.' },
    { do: 'type', find: field('Cheque number'), value: '000145', caption: 'Enter the number printed on the cheque.' },
    { do: 'type', find: field('Payee (optional until issue)'), value: 'City Supplies', caption: 'Enter who it is for.' },
    { do: 'click', find: button('Create leaf'), caption: 'Click Create leaf.' },
    { do: 'click', find: inRow('000145', button('Issue')), caption: 'When you hand the cheque over, click Issue.' },
    { do: 'type', find: field('Issue date'), value: isoDay(), caption: 'Set the date on the cheque.' },
    { do: 'type', find: field('Amount'), value: 690, caption: 'Enter the amount.' },
    { do: 'choose', find: field('Debit / offset GL account'), value: accounts.payable.id, caption: 'Choose what the cheque pays for. Here it clears money owed to a vendor.' },
    { do: 'click', find: button('Confirm'), caption: 'Click Confirm. The payment is now in your books.' },
    { do: 'click', find: inRow('000145', button('Clear')), caption: 'When the cheque shows on your bank statement, click Clear.' },
    { do: 'type', find: field('Cleared date'), value: isoDay(), caption: 'Set the date the bank paid it.' },
    { do: 'click', find: button('Confirm'), caption: 'Confirm to finish.' },
    { do: 'point', find: row('000145'), caption: 'The cheque is cleared.' }
  ]
};

export const cashForecastTutorial = {
  id: 'cash-forecast',
  title: 'Forecast your cash',
  summary: 'See how much money each bank account will have after the payments you have planned.',
  page: ROUTES.cashForecast,
  permissions: [PERMISSIONS.bankingTreasuryRead],
  createPractice() {
    const days = (url) => Number(new URLSearchParams(String(url).split('?')[1]).get('horizonDays') ?? 30);
    const totals = (openingBalance, outflows) => ({ openingBalance, totalInflows: '0.00', totalOutflows: outflows, projectedClosingBalance: (openingBalance - outflows).toFixed(2) });
    const account = (entry, openingBalance, outflows) => ({
      bankAccountId: entry.id, code: entry.code, name: entry.name, currencyCode: 'GHS', openingBalance, inflows: '0.00', outflows, projectedClosingBalance: (openingBalance - outflows).toFixed(2), events: []
    });
    return practice([
      get(`${BASE}/cash-forecast`, (_, url) => {
        const outflows = days(url) > 30 ? 9400 : 4100;
        return {
          startDate: isoDay(), endDate: isoDay(days(url)), horizonDays: days(url), mixedCurrency: false, summaryByCurrency: [{ currencyCode: 'GHS', ...totals(29600, outflows) }],
          accounts: [account(bank, 24600, outflows), account(savings, 5000, 0)]
        };
      }),
      get(`${BASE}/cash-forecast/snapshots`, () => [])
    ]);
  },
  tryIt: { label: 'Forecast my cash', to: ROUTES.cashForecast },
  doneMessage: 'You have seen how to forecast your cash. It counts payment runs and transfers that are submitted or approved but not yet recorded.',
  steps: [
    openTreasury,
    { do: 'click', find: pageLink(ROUTES.cashForecast), caption: 'Choose Cash forecast.' },
    { do: 'type', find: field('Start date'), value: isoDay(), caption: 'Set the day to start from.' },
    { do: 'type', find: field('Horizon days'), value: 60, caption: 'Enter how many days ahead to look.' },
    { do: 'click', find: button('Generate forecast'), caption: 'Click Generate forecast.' },
    { do: 'point', find: row('GCB-001'), caption: 'For each account you see what is there now, what comes in, what goes out and what is left.' },
    { do: 'point', find: field('Save evidence snapshot'), caption: 'Choose Yes here to keep a copy of the forecast.' }
  ]
};

export const treasuryControlsTutorial = {
  id: 'treasury-controls',
  title: 'Set payment safety rules',
  summary: 'Make sure one person cannot create, approve and pay on their own.',
  page: ROUTES.treasuryControls,
  permissions: mayManage,
  createPractice() {
    let controls = {
      enforce_maker_checker: true, require_execution_by_different_user: false, require_payment_run_approval: true, require_transfer_approval: true, default_reconciliation_tolerance: '0.01'
    };
    return practice([
      get(`${BASE}/controls`, () => controls),
      put(`${BASE}/controls`, (body) => { controls = { ...controls, require_execution_by_different_user: body.requireExecutionByDifferentUser }; return controls; })
    ]);
  },
  tryIt: { label: 'Open my payment rules', to: ROUTES.treasuryControls },
  doneMessage: 'You have seen the payment safety rules. If you are the only person handling payments, you may need to turn some of them off.',
  steps: [
    openTreasury,
    { do: 'click', find: pageLink(ROUTES.treasuryControls), caption: 'Choose Controls.' },
    { do: 'point', find: textOf('Maker-checker approval'), caption: 'With this on, the person who creates a payment cannot approve it.' },
    { do: 'click', find: field('Separate execution'), caption: 'Turn this on so the person who approves a payment cannot also record it.' },
    { do: 'point', find: textOf('Payment-run approval'), caption: 'These two decide whether payment runs and transfers need approval at all.' },
    { do: 'click', find: button('Save controls'), caption: 'Click Save controls. The rules apply straight away.' }
  ]
};

export const matchingRulesTutorial = {
  id: 'matching-rules',
  title: 'Set up bank matching rules',
  summary: 'Decide how close a bank line must be to an entry before the app suggests a match.',
  page: ROUTES.bankingMatchingRules,
  permissions: [PERMISSIONS.bankingMatchingRulesManage],
  createPractice() {
    let rules = [];
    return practice([
      get('/modules/banking/matching/rules', () => rules),
      post('/modules/banking/matching/rules', (body) => { rules = [{ id: id('match-rule'), ...body, created_at: now(), updated_at: now() }]; return rules[0]; })
    ]);
  },
  tryIt: { label: 'Set up real rules', to: ROUTES.bankingMatchingRules },
  doneMessage: 'You have seen how to set up a matching rule. The app uses it to suggest matches on your bank statements.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.banking), caption: 'Open Banking from the side menu.' },
    { do: 'click', find: pageLink(ROUTES.bankingMatchingRules), caption: 'Choose Matching controls.' },
    { do: 'click', find: button('New Rule'), caption: 'Click New Rule.' },
    { do: 'type', find: field('Rule Name'), value: 'Normal matching', caption: 'Name the rule.' },
    { do: 'type', find: field('Amount Tolerance'), value: 0.5, caption: 'Enter how far apart the amounts may be. Use 0 if they must be the same.' },
    { do: 'type', find: field('Date Window (Days)'), value: 5, caption: 'Enter how many days apart the dates may be. Bank dates are often a few days later.' },
    { do: 'type', find: field('Description Similarity'), value: 0.3, caption: 'Enter how alike the descriptions must be, from 0 to 1.' },
    { do: 'click', find: button('Create Rule'), caption: 'Click Create Rule.' },
    { do: 'point', find: textOf('Normal matching'), caption: 'The rule is on and will be used for your next statement.' }
  ]
};
