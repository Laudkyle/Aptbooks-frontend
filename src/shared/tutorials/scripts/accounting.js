import { PERMISSIONS } from '../../../app/constants/permissions.js';
import { ROUTES } from '../../../app/constants/routes.js';
import { endpoints } from '../../api/endpoints.js';
import { accountList, accounts, currency, currentPeriodId, get, id, lastPeriodId, nextPeriod, now, patch, periods, post, practice, put } from '../sampleData.js';
import { button, cell, field, heading, inRow, sideLink, textOf, within } from '../tutorialEngine.js';

const { accounts: accountPaths, balances, journals, periods: periodPaths, statements } = endpoints.accounting;

export const chartOfAccountsTutorial = {
  id: 'chart-of-accounts',
  title: 'Set up the chart of accounts',
  summary: 'Add an account, change its name and see how to archive it.',
  permissions: [PERMISSIONS.accountingCoaRead, PERMISSIONS.accountingCoaManage],
  createPractice() {
    let added = null;
    const newId = id('account-new');
    const change = (body) => { added = { ...added, ...body, category_name: body.categoryName }; return added; };
    return practice([
      get(accountPaths.list(), () => (added ? [...accountList, added] : accountList)),
      post(accountPaths.create, (body) => {
        added = { ...body, id: newId, account_type_code: body.accountTypeCode, category_name: body.categoryName, is_postable: body.isPostable };
        return { id: newId };
      }),
      get(accountPaths.detail(newId), () => added),
      put(accountPaths.update(newId), change),
      patch(accountPaths.update(newId), change),
      get(accountPaths.report(newId), () => ({ account: { currencyCode: currency(), normalBalance: 'debit' }, summary: { months: 6 }, trend: [], recent: [] }))
    ]);
  },
  tryIt: { label: 'Add a real account', to: ROUTES.accountingCoaNew },
  doneMessage: 'You have seen how to add and change an account. Every transaction in the app is recorded against one of these accounts.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.accountingCoa), caption: 'Open Chart of Accounts from the side menu.' },
    { do: 'click', find: button('New Account'), caption: 'These are the accounts your books are kept in. Click New Account to add one.' },
    { do: 'type', find: field('Code'), value: '6250', caption: 'Give it a code. Similar accounts usually have codes close together.' },
    { do: 'type', find: field('Name'), value: 'Internet', caption: 'Give it a clear name.' },
    { do: 'choose', find: field('Account type'), value: 'EXPENSE', caption: 'Choose the type. A cost of running the business is an Expense.' },
    { do: 'type', find: field('Category (optional)'), value: 'Operating expenses', caption: 'A category groups it with similar accounts in reports.' },
    { do: 'point', find: field('Postable'), caption: 'Postable means transactions can be recorded in it. Choose No for an account that only groups others.' },
    { do: 'click', find: button('Create'), caption: 'Click Create.' },
    { do: 'type', find: within('Account settings', field('Name')), value: 'Internet and Phone', caption: 'The account now has its own page. You can change its name here at any time.' },
    { do: 'click', find: button('Save changes'), caption: 'Click Save changes.' },
    { do: 'point', find: button('Archive'), needs: PERMISSIONS.accountingCoaArchive, caption: 'When you no longer need an account, Archive takes it out of use and keeps its history.' }
  ]
};

export const postJournalTutorial = {
  id: 'post-journal',
  title: 'Post a journal entry',
  summary: 'Enter a journal by hand, balance it, get it approved and post it.',
  permissions: [PERMISSIONS.accountingJournalRead, PERMISSIONS.accountingPeriodRead, PERMISSIONS.accountingJournalCreate],
  createPractice() {
    const journalId = id('journal');
    let journal = null;
    let lines = [];
    const move = (status, stamp) => () => {
      journal = { ...journal, status, [`${stamp}_at`]: now(), [`${stamp}_by`]: id('colleague'), [`${stamp}_by_name`]: 'Sample colleague' };
      return { journalId, status };
    };
    return practice([
      get(journals.list(), () => []),
      post(journals.create, (body) => {
        journal = {
          id: journalId, entry_no: 101, status: 'draft', memo: body.memo, entry_date: body.entryDate, period_id: body.periodId, period_code: periods()[0].code,
          type_code: body.typeCode, type_name: 'General', base_currency_code: currency(), created_by: id('colleague'), created_by_name: 'Sample colleague',
          created_at: now(), organization_name: 'Sample company'
        };
        lines = body.lines.map((line, index) => {
          const account = accountList.find((item) => item.id === line.accountId);
          return { id: id(`line${index}`), line_no: index + 1, account_id: account.id, account_code: account.code, account_name: account.name, description: line.description, debit: line.debit ?? '0', credit: line.credit ?? '0', currency_code: currency() };
        });
        return { journalId, status: 'draft' };
      }),
      get(journals.detail(journalId), () => ({ journal, lines, workflow: { approvalRequired: true, creatorCanApprove: true, creatorCanPost: true } })),
      post(journals.submit(journalId), move('submitted', 'submitted')),
      post(journals.approve(journalId), move('approved', 'approved')),
      post(journals.post(journalId), move('posted', 'posted'))
    ]);
  },
  tryIt: { label: 'Enter a real journal', to: ROUTES.accountingJournalNew },
  doneMessage: 'You have seen how to post a journal. Most entries are made for you by invoices, bills and payments. Use journals for corrections and adjustments.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.accountingJournals), caption: 'Open Journals from the side menu.' },
    { do: 'click', find: button('New journal'), caption: 'Click New journal.' },
    { do: 'choose', find: field('Period'), value: currentPeriodId, caption: 'Choose the accounting period the entry belongs to.' },
    { do: 'type', find: field('Memo (can be completed later)'), value: 'Owner put cash into the bank', caption: 'Say what the entry is for.' },
    { do: 'choose', find: cell('Account', 0), value: accounts.bank.id, caption: 'On the first line, choose the account that receives the money.' },
    { do: 'type', find: cell('Description', 0), value: 'Cash paid in', caption: 'Describe the line.' },
    { do: 'type', find: cell('Debit', 0), value: '5000', caption: 'Enter the amount under Debit.' },
    { do: 'choose', find: cell('Account', 1), value: accounts.capital.id, caption: 'On the second line, choose where the money came from.' },
    { do: 'type', find: cell('Description', 1), value: 'Capital from owner', caption: 'Describe this line too.' },
    { do: 'type', find: cell('Credit', 1), value: '5000', caption: 'Enter the same amount under Credit. Debits and credits must be equal.' },
    { do: 'click', find: button('Save draft'), caption: 'The totals below the lines now say Balanced. Click Save draft.' },
    { do: 'click', find: button('Submit for approval'), needs: PERMISSIONS.accountingJournalSubmit, caption: 'Check the lines, then submit the journal for approval.' },
    { do: 'click', find: button('Approve'), needs: PERMISSIONS.accountingJournalApprove, caption: 'The approver opens it and clicks Approve.' },
    { do: 'click', find: button('Post'), needs: PERMISSIONS.accountingJournalPost, caption: 'Click Post to put it in your books.' },
    { do: 'point', find: heading('Journal Entry #101'), caption: 'The journal is posted. It can no longer be edited, but it can be voided if it was wrong.' }
  ]
};

const upcoming = nextPeriod();
const lastCode = periods()[1].code;

export const periodsTutorial = {
  id: 'periods',
  title: 'Open, lock and close a period',
  summary: 'Create next month\'s period, then lock and close the month that has ended.',
  permissions: [PERMISSIONS.accountingPeriodRead, PERMISSIONS.accountingPeriodManage],
  createPractice() {
    let list = periods();
    const move = (periodId, status) => () => {
      list = list.map((period) => (period.id === periodId ? { ...period, status } : period));
      return { id: periodId, status };
    };
    return practice([
      get(periodPaths.list, () => list),
      post(periodPaths.create, (body) => {
        list = [{ ...upcoming, code: body.code, start_date: body.startDate, end_date: body.endDate }, ...list];
        return { id: upcoming.id };
      }),
      post(periodPaths.lock(lastPeriodId), move(lastPeriodId, 'locked')),
      post(periodPaths.unlock(lastPeriodId), move(lastPeriodId, 'open')),
      get(periodPaths.closePreview(lastPeriodId), () => ({ period: list.find((period) => period.id === lastPeriodId), canClose: true, blockers: [], checks: { draftJournalsCount: 0, missingRequiredAccruals: [], failedAccrualRunsCount: 0 } })),
      post(periodPaths.close(lastPeriodId), move(lastPeriodId, 'closed'))
    ]);
  },
  tryIt: { label: 'Open my periods', to: ROUTES.accountingPeriods },
  doneMessage: 'You have seen how periods work. Keep the current month open, and close each month once its figures are final.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.accountingPeriods), caption: 'Open Periods from the side menu.' },
    { do: 'click', find: button('New Period'), caption: 'Transactions can only be recorded in an open period. Click New Period to add the next month.' },
    { do: 'type', find: field('Period Code'), value: upcoming.code, caption: 'Name the period by its year and month.' },
    { do: 'type', find: field('Start Date'), value: upcoming.start_date, caption: 'Enter its first day.' },
    { do: 'type', find: field('End Date'), value: upcoming.end_date, caption: 'Enter its last day.' },
    { do: 'click', find: button('Create Period'), caption: 'Click Create Period.' },
    { do: 'click', find: inRow(lastCode, button('Lock')), needs: PERMISSIONS.accountingPeriodLock, caption: 'Last month has ended. Lock it to stop new entries while you check the figures.' },
    { do: 'click', find: inRow(lastCode, button('Unlock')), needs: PERMISSIONS.accountingPeriodUnlock, caption: 'If you need to correct something, unlock it again.' },
    { do: 'click', find: inRow(lastCode, button('Close period')), needs: PERMISSIONS.accountingPeriodClose, caption: 'When the figures are final, choose Close period.' },
    { do: 'point', find: within('Close preview', textOf('This period is ready to close.')), caption: 'The app checks for unfinished work first. Anything listed here must be fixed before closing.' },
    { do: 'point', find: field('Auto run accruals'), caption: 'Leave this on Yes, so entries that are due are made before the period closes.' },
    { do: 'click', find: button('Close period'), caption: 'Click Close period.' },
    { do: 'point', find: inRow(lastCode, button('Reopen')), caption: 'The month is closed. You can still reopen it here if you find a mistake.' },
    { do: 'point', find: inRow(lastCode, button('Roll Forward')), needs: PERMISSIONS.accountingPeriodRollForward, caption: 'Roll Forward creates the period that follows this one for you.' }
  ]
};

/* One set of figures that agrees across all five reports. */
const balance = (account, debit, credit) => ({ account_id: account.id, code: account.code, name: account.name, debit, credit, base_currency_code: currency() });
const trialBalance = () => [
  balance(accounts.bank, '48300.00', '0'), balance(accounts.receivable, '12500.00', '0'), balance(accounts.stock, '9200.00', '0'),
  balance(accounts.payable, '0', '7400.00'), balance(accounts.vat, '0', '1600.00'), balance(accounts.capital, '0', '40000.00'),
  balance(accounts.sales, '0', '62000.00'), balance(accounts.costOfSales, '24000.00', '0'), balance(accounts.rent, '6000.00', '0'),
  balance(accounts.salaries, '11000.00', '0')
];
const accountLine = (account, amount) => ({ id: account.id, label: `${account.code} ${account.name}`, line_type: 'account', amount });
const section = (code, label, amount, children) => ({ id: id(code), section_code: code, label, line_type: 'section', amount, children });
const incomeStatement = () => ({
  base_currency_code: currency(),
  lines: [
    section('REV', 'Revenue', '62000.00', [accountLine(accounts.sales, '62000.00')]),
    section('COGS', 'Cost of sales', '24000.00', [accountLine(accounts.costOfSales, '24000.00')]),
    section('OPEX', 'Operating expenses', '17000.00', [accountLine(accounts.rent, '6000.00'), accountLine(accounts.salaries, '11000.00')]),
    { id: id('net-income'), section_code: 'NET_INCOME', label: 'Net income', line_type: 'formula', amount: '21000.00' }
  ]
});
const balanceSheet = () => ({
  base_currency_code: currency(),
  lines: [
    section('ASSETS', 'Assets', '70000.00', [accountLine(accounts.bank, '48300.00'), accountLine(accounts.receivable, '12500.00'), accountLine(accounts.stock, '9200.00')]),
    section('LIABILITIES', 'Liabilities', '9000.00', [accountLine(accounts.payable, '7400.00'), accountLine(accounts.vat, '1600.00')]),
    section('EQUITY', 'Equity', '61000.00', [accountLine(accounts.capital, '40000.00'), { id: id('earnings'), label: 'Profit for the year', line_type: 'account', amount: '21000.00' }])
  ]
});
const cashLine = (key, label, activity, amount, type = 'line') => ({ id: id(key), label, activity, amount, line_type: type });
const cashFlow = () => ({
  data: {
    base_currency_code: currency(),
    data: {
      from: periods()[0].start_date, to: periods()[0].end_date,
      totals: { operating: '18300.00', investing: '0.00', financing: '0.00', net_change: '18300.00' },
      lines: [
        cashLine('cash-open', 'Opening balance', 'summary', '30000.00', 'opening_balance'),
        cashLine('cash-in', 'Received from customers', 'operating', '57500.00'),
        cashLine('cash-out', 'Paid to vendors and staff', 'operating', '-39200.00'),
        cashLine('cash-close', 'Closing balance', 'summary', '48300.00', 'closing_balance')
      ]
    }
  }
});
const equity = () => ({
  data: {
    base_currency_code: currency(),
    data: {
      from: periods()[0].start_date, to: periods()[0].end_date, opening_balance: '40000.00', net_income: '21000.00', movements: {}, total_movements: '0.00',
      computed_closing_balance: '61000.00', reported_closing_balance: '61000.00', integrity: { within_tolerance: true, difference: '0.00' }
    }
  }
});

export const statementsTutorial = {
  id: 'financial-statements',
  title: 'Read the financial statements',
  summary: 'Open the five main reports and see what each one tells you.',
  permissions: [PERMISSIONS.accountingBalancesRead, PERMISSIONS.accountingPeriodRead],
  createPractice: () => practice([
    get(balances.trialBalance(), trialBalance),
    get(statements.trialBalance(), trialBalance),
    get(statements.incomeStatement(), incomeStatement),
    get(statements.balanceSheet(), balanceSheet),
    get(statements.cashFlow(), cashFlow),
    get(statements.changesInEquity(), equity)
  ]),
  tryIt: { label: 'Open my profit and loss', to: ROUTES.accountingPnL },
  doneMessage: 'You have seen the five main reports. Each one is built from posted transactions, so drafts do not appear in them.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.accountingTrialBalance), caption: 'Start with the Trial Balance.' },
    { do: 'choose', find: field('Period'), value: currentPeriodId, caption: 'Choose the period you want to look at.' },
    { do: 'point', find: textOf('Trial Balance is Balanced ✓'), caption: 'It lists every account. Total debits and credits should be equal, as they are here.' },
    { do: 'click', find: sideLink(ROUTES.accountingPnL), caption: 'Next, open Profit and Loss.' },
    { do: 'choose', find: within('Display Mode', field('Period')), value: currentPeriodId, caption: 'Choose the period again.' },
    { do: 'point', find: textOf('Net Income'), caption: 'It takes your costs away from your sales. Net Income is the profit you made.' },
    { do: 'click', find: sideLink(ROUTES.accountingBalanceSheet), caption: 'Open the Balance Sheet.' },
    { do: 'point', find: textOf('Total Assets'), caption: 'Total Assets is everything the business owns or is owed.' },
    { do: 'point', find: textOf('Total Liabilities & Equity'), caption: 'This is what it owes, plus the owners\' share. It always equals Total Assets.' },
    { do: 'click', find: sideLink(ROUTES.accountingCashflow), caption: 'Open Cash Flow.' },
    { do: 'point', find: heading('Cash Flow Statement'), caption: 'This shows where cash came from and where it went. Profit and cash are often different.' },
    { do: 'click', find: sideLink(ROUTES.accountingChangesEquity), caption: 'Last, open Changes in Equity.' },
    { do: 'point', find: textOf('Computed Closing Balance'), caption: 'It explains how the owners\' share moved from the start of the period to the end.' }
  ]
};
