import { PERMISSIONS } from '../../../app/constants/permissions.js';
import { ROUTES } from '../../../app/constants/routes.js';
import { accounts, bankAccounts, byId, currency, currentPeriodId, get, id, isoDay, periods, post, practice } from '../sampleData.js';
import { button, field, inRow, pageLink, sideLink, textOf, within } from '../tutorialEngine.js';

const BASE = '/modules/banking';
const [bank] = bankAccounts;

export const addBankAccountTutorial = {
  id: 'add-bank-account',
  title: 'Add a bank account',
  summary: 'Add a bank account and link it to your books.',
  page: ROUTES.bankingAccounts,
  permissions: [PERMISSIONS.bankingAccountsRead, PERMISSIONS.bankingAccountsManage],
  createPractice() {
    let list = [];
    return practice([
      get(`${BASE}/accounts`, () => list),
      post(`${BASE}/accounts`, (body) => {
        list = [{
          id: bank.id, code: body.code, name: body.name, bank_name: body.bankName, branch_name: body.branchName, account_type: body.accountType,
          account_number_masked: body.accountNumberMasked, currency_code: body.currencyCode, gl_account_id: body.glAccountId,
          minimum_balance: body.minimumBalance, reconciliation_tolerance: body.reconciliationTolerance, is_active: true
        }];
        return list[0];
      })
    ]);
  },
  tryIt: { label: 'Add a real bank account', to: ROUTES.bankingAccounts },
  doneMessage: 'You have seen how to add a bank account. You can now import its statements and reconcile it.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.banking), caption: 'Open Banking from the side menu.' },
    { do: 'click', find: pageLink(ROUTES.bankingAccounts), caption: 'Choose Bank accounts.' },
    { do: 'click', find: button('New bank account'), caption: 'Click New bank account.' },
    { do: 'type', find: field('Account code'), value: 'GCB-001', caption: 'Give the account a short code.' },
    { do: 'type', find: field('Account name'), value: 'GCB Main Account', caption: 'Name it so everyone knows which account it is.' },
    { do: 'type', find: field('Bank / institution'), value: 'GCB Bank', caption: 'Enter the bank.' },
    { do: 'type', find: field('Masked account number'), value: '****1234', caption: 'Enter only the last digits of the account number, to keep it safe.' },
    { do: 'choose', find: field('GL Account'), value: accounts.bank.id, caption: 'Choose the account in your books that holds this bank\'s balance.' },
    { do: 'click', find: button('Save account'), caption: 'Click Save account.' },
    { do: 'point', find: inRow('GCB-001', button('Edit')), caption: 'The bank account is in the list. Use Edit if its details change.' }
  ]
};

const statementId = id('statement');
const csv = [
  'txnDate,amount,description,reference',
  `${isoDay(-3)},1150.00,Transfer from Sunrise Stores,TRF-201`,
  `${isoDay(-2)},-690.00,Payment to City Supplies,TRF-202`
].join('\n');

export const importStatementTutorial = {
  id: 'import-statement',
  title: 'Import a bank statement and match it',
  summary: 'Bring in a statement from your bank and match each line to your books.',
  page: ROUTES.bankingStatements,
  permissions: [PERMISSIONS.bankingStatementsRead, PERMISSIONS.bankingStatementsManage, PERMISSIONS.bankingMatchingSuggest],
  createPractice() {
    let statement = null;
    let lines = [];
    const suggestion = (lineId) => {
      const line = byId(lines, lineId);
      return [{
        journal_entry_line_id: `${lineId}-match`, journal_entry_id: `${lineId}-journal`, journal_entry_no: lineId === id('line1') ? 88 : 91, score: 0.98,
        entry_date: line?.txn_date, memo: line?.description, signed_amount: line?.amount, amount_diff: '0.00'
      }];
    };
    const move = (status) => () => { statement = { ...statement, status }; return statement; };
    return practice([
      get(`${BASE}/statements`, () => (statement ? [statement] : [])),
      post(`${BASE}/statements`, (body) => {
        statement = {
          id: statementId, bank_account_id: body.bankAccountId, statement_date: body.statementDate, status: 'draft',
          opening_balance: body.openingBalance, closing_balance: body.closingBalance, currency_code: currency(), control: { line_total: '0.00' }
        };
        return statement;
      }),
      get(`${BASE}/statements/${statementId}`, () => statement),
      get(`${BASE}/statements/${statementId}/lines`, () => lines),
      post(`${BASE}/statements/${statementId}/lines/import-csv`, (text) => {
        lines = String(text).trim().split('\n').slice(1).map((textLine, index) => {
          const [date, amount, description, reference] = textLine.split(',');
          return { id: id(`line${index + 1}`), txn_date: date, amount, description, reference, matched: false };
        });
        statement = { ...statement, control: { line_total: '460.00' } };
        return { inserted: lines.length };
      }),
      ...[id('line1'), id('line2')].flatMap((lineId) => [
        get(`${BASE}/matching/lines/${lineId}/suggestions`, () => suggestion(lineId)),
        post(`${BASE}/statements/lines/${lineId}/match`, () => {
          lines = lines.map((line) => (line.id === lineId ? { ...line, matched: true } : line));
          return { id: lineId };
        })
      ]),
      post(`${BASE}/statements/${statementId}/validate`, move('validated')),
      post(`${BASE}/statements/${statementId}/lock`, move('locked'))
    ]);
  },
  tryIt: { label: 'Open my statements', to: ROUTES.bankingStatements },
  doneMessage: 'You have seen how to import a statement and match it. When every line is matched, you are ready to reconcile the bank account.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.banking), caption: 'Open Banking from the side menu.' },
    { do: 'click', find: pageLink(ROUTES.bankingStatements), caption: 'Choose Statements.' },
    { do: 'click', find: button('Create statement'), caption: 'Click Create statement.' },
    { do: 'choose', find: field('Bank account'), value: bank.id, caption: 'Choose the bank account the statement is for.' },
    { do: 'type', find: field('Statement date'), value: isoDay(-1), caption: 'Enter the date on the statement.' },
    { do: 'type', find: field('Opening balance'), value: '2000.00', caption: 'Enter the balance at the top of the statement.' },
    { do: 'type', find: field('Closing balance'), value: '2460.00', caption: 'Enter the balance at the bottom.' },
    { do: 'click', find: button('Create'), caption: 'Click Create.' },
    { do: 'click', find: inRow('GCB-001', button('Open')), caption: 'Open the statement to add its lines.' },
    { do: 'click', find: button('Import CSV'), caption: 'Most banks let you download a CSV file. Click Import CSV.' },
    { do: 'type', instant: true, find: field('CSV Text'), value: csv, caption: 'Choose the file from your computer, or paste its contents here.' },
    { do: 'click', find: button('Import'), caption: 'Click Import.' },
    { do: 'click', find: inRow('TRF-201', button('Find match')), caption: 'Each line needs a match in your books. Click Find match on the first one.' },
    { do: 'click', find: inRow('Journal #88', button('Match')), caption: 'The app suggests the entry with the same amount. Click Match to accept it.' },
    { do: 'click', find: inRow('TRF-202', button('Find match')), caption: 'Do the same for the next line.' },
    { do: 'click', find: inRow('Journal #91', button('Match')), caption: 'Accept this match too.' },
    { do: 'click', find: button('Validate'), caption: 'Every line is matched. Click Validate to check that the statement adds up.' },
    { do: 'click', find: button('Lock statement'), caption: 'Lock the statement so nobody changes it by accident.' },
    { do: 'point', find: textOf('locked'), caption: 'The statement is finished.' }
  ]
};

const reconciliationId = id('reconciliation');

export const reconcileTutorial = {
  id: 'reconcile-bank',
  title: 'Reconcile a bank account',
  summary: 'Check that your books agree with the bank for the month.',
  page: ROUTES.bankingReconciliations,
  permissions: [PERMISSIONS.bankingReconciliationsRead, PERMISSIONS.bankingReconciliationRun],
  createPractice() {
    let result = null;
    return practice([
      get(`${BASE}/reconciliations`, () => (result ? [result] : [])),
      post(`${BASE}/reconciliations`, (body) => {
        result = {
          id: reconciliationId, bank_account_id: body.bankAccountId, bank_account_code: bank.code, bank_account_name: bank.name, period_id: body.periodId,
          period_code: periods()[0].code, ledger_balance: '2460.00', statement_balance: '2460.00', difference: '0.00', is_locked: false
        };
        return result;
      }),
      get(`${BASE}/reconciliations/${reconciliationId}`, () => result),
      get(`${BASE}/reconciliations/${reconciliationId}/diff`, () => ({ ledger_balance: '2460.00', statement_balance: '2460.00', difference: '0.00', unmatched_lines: 0, unposted_journals: 0 })),
      post(`${BASE}/reconciliations/${reconciliationId}/close`, () => { result = { ...result, is_locked: true }; return result; })
    ]);
  },
  tryIt: { label: 'Open my reconciliations', to: ROUTES.bankingReconciliations },
  doneMessage: 'You have seen how to reconcile a bank account. Do this every month, after matching the statement lines.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.banking), caption: 'Open Banking from the side menu.' },
    { do: 'click', find: pageLink(ROUTES.bankingReconciliations), caption: 'Choose Reconciliation.' },
    { do: 'click', find: button('Run reconciliation'), caption: 'Click Run reconciliation.' },
    { do: 'choose', find: field('Bank account'), value: bank.id, caption: 'Choose the bank account.' },
    { do: 'choose', find: field('Period'), value: currentPeriodId, caption: 'Choose the month you are checking.' },
    { do: 'click', find: button('Run'), caption: 'Click Run. The app compares your books with the bank statement.' },
    { do: 'click', find: inRow('GCB-001', button('Open')), caption: 'Open the result.' },
    { do: 'point', find: within('Reconciliation', textOf('Difference')), caption: 'The difference should be zero. If it is not, look for statement lines that are not matched yet.' },
    { do: 'click', find: button('Close'), caption: 'The balances agree, so click Close to finish the month.' },
    { do: 'point', find: button('Unlock'), caption: 'The reconciliation is now locked. Unlock it here if you ever need to redo it.' }
  ]
};
