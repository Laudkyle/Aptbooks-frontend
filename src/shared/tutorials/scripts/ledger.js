import { PERMISSIONS } from '../../../app/constants/permissions.js';
import { ROUTES } from '../../../app/constants/routes.js';
import { endpoints } from '../../api/endpoints.js';
import { accounts, currentPeriodId, get, id, isoDay, now, periods, post, practice, put } from '../sampleData.js';
import { button, cell, field, row, sideLink, textOf, within } from '../tutorialEngine.js';

const { accounting } = endpoints;

export const accountActivityTutorial = {
  id: 'account-activity',
  title: 'Check one account\'s activity',
  summary: 'See every entry that went through an account between two dates.',
  permissions: [PERMISSIONS.accountingBalancesRead],
  createPractice() {
    const line = (number, days, description, debit, credit) => ({
      journal_id: id(`journal-${number}`), entry_no: number, entry_date: isoDay(days), status: 'posted', line_no: 1, description, debit, credit, currency_code: 'GHS', fx_rate: '1.000000', amount_base: Number(debit) ? debit : credit
    });
    return practice([
      get(accounting.balances.accountActivity(), () => [
        line(88, -12, 'Payment from Sunrise Stores', '1150.00', '0.00'), line(91, -8, 'Paid City Supplies', '0.00', '690.00'), line(95, -3, 'Bank charges', '0.00', '12.00')
      ])
    ]);
  },
  tryIt: { label: 'Check a real account', to: ROUTES.accountingAccountActivity },
  doneMessage: 'You have seen how to check an account. Use this when a balance looks wrong and you want to find out why.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.accountingAccountActivity), caption: 'Open Account Activity from the side menu.' },
    { do: 'choose', find: field('Account'), value: accounts.bank.id, caption: 'Choose the account you want to check.' },
    { do: 'type', find: field('From'), value: isoDay(-30), caption: 'Set the first day.' },
    { do: 'type', find: field('To'), value: isoDay(), caption: 'Set the last day.' },
    { do: 'point', find: row('Payment from Sunrise Stores'), caption: 'Every entry is listed. Debits add to a bank account and credits take from it.' },
    { do: 'type', find: field('Search'), value: 'supplies', caption: 'Search by entry number, description, date or amount. The analytics above follow your search.' },
    { do: 'point', find: button('91'), caption: 'Click an entry number to open the whole journal.' }
  ]
};

export const exchangeRatesTutorial = {
  id: 'exchange-rates',
  title: 'Set exchange rates',
  summary: 'Enter the rate the app uses when you buy or sell in another currency.',
  permissions: [PERMISSIONS.accountingFxRead, PERMISSIONS.accountingFxManage],
  createPractice() {
    let types = [];
    let rates = [];
    const { fx } = accounting;
    return practice([
      get(fx.rateTypes, () => ({ data: types })),
      post(fx.createRateType, (body) => { types = [{ id: id('rate-type'), ...body }]; return { data: types[0] }; }),
      get(fx.rates(), () => ({ data: rates })),
      put(fx.upsertRate, (body) => {
        rates = [{ id: id('rate'), rate_type: body.rateTypeCode, from_currency: body.fromCurrency, to_currency: body.toCurrency, rate: body.rate, effective_date: body.effectiveDate }];
        return { data: rates[0] };
      }),
      get(fx.effectiveRate(), () => ({ data: { rate: '15.500000', inverted: false, effectiveDate: isoDay() } }))
    ]);
  },
  tryIt: { label: 'Set a real rate', to: ROUTES.accountingFx },
  doneMessage: 'You have seen how to set an exchange rate. The app uses the latest rate on or before the date of each document.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.accountingFx), caption: 'Open FX Rates from the side menu.' },
    { do: 'type', find: field('Code'), value: 'SPOT', caption: 'The first time, add a kind of rate. SPOT is the everyday rate.' },
    { do: 'type', find: field('Name'), value: 'Daily rate', caption: 'Give it a name.' },
    { do: 'click', find: button('Create Type'), caption: 'Click Create Type.' },
    { do: 'click', find: button('Exchange Rates'), caption: 'Open Exchange Rates.' },
    { do: 'choose', find: field('Rate Type'), value: 'SPOT', caption: 'Choose the kind of rate.' },
    { do: 'choose', find: field('From Currency'), value: 'USD', caption: 'Choose the foreign currency.' },
    { do: 'choose', find: field('To Currency'), value: 'GHS', caption: 'Choose your own currency.' },
    { do: 'type', find: field('Effective Date'), value: isoDay(), caption: 'Set the day the rate starts.' },
    { do: 'type', find: field('Exchange Rate'), value: 15.5, caption: 'Enter how much one dollar costs.' },
    { do: 'click', find: button('Save Rate'), caption: 'Click Save Rate.' },
    { do: 'point', find: row('USD'), caption: 'The rate is saved. Add a new one whenever it changes.' }
  ]
};

export const accrualsTutorial = {
  id: 'set-up-accruals',
  title: 'Set up accruals',
  summary: 'Record a cost every month before its bill arrives, and take it back out the next month.',
  permissions: [PERMISSIONS.accountingAccrualsRead, PERMISSIONS.accountingAccrualsManage],
  createPractice() {
    let rule = null;
    let runs = [];
    const { accruals } = accounting;
    const run = (key) => () => {
      runs = [{ id: id(key), accrual_rule_id: rule.id, rule_code: rule.code, rule_name: rule.name, status: 'posted', as_of_date: isoDay(), created_at: now() }, ...runs];
      return key === 'reversal' ? { runId: id(key) } : [{ runId: id(key) }];
    };
    return practice([
      get(accruals.rules, () => (rule ? [rule] : [])),
      post(accruals.createRule, (body) => { rule = { id: id('accrual'), code: body.code, name: body.name, rule_type: body.ruleType, frequency: body.frequency, status: body.status }; return rule; }),
      get(accruals.runs(), () => runs),
      post(accruals.runPeriodEnd, run('accrual-run')),
      post(accruals.runReversals, run('reversal'))
    ]);
  },
  tryIt: { label: 'Set up a real accrual', to: ROUTES.accountingAccrualNew },
  doneMessage: 'You have seen how to set up an accrual. Run it at the end of each month, and run the reversals at the start of the next.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.accountingAccruals), caption: 'Open Accruals from the side menu.' },
    { do: 'click', find: button('New Rule'), caption: 'Click New Rule.' },
    { do: 'type', find: field('Code'), value: 'RENT', caption: 'Give the rule a short code.' },
    { do: 'type', find: field('Name'), value: 'Monthly rent', caption: 'Name the cost.' },
    { do: 'choose', find: field('Rule type'), value: 'REVERSING', caption: 'Choose Reversing, so the entry is taken back out next month when the real bill is recorded.' },
    { do: 'choose', find: field('Frequency'), value: 'PERIOD_END', caption: 'Choose to record it at the end of each period.' },
    { do: 'choose', find: cell('Account', 0), value: accounts.rent.id, caption: 'On the first line, choose the cost account.' },
    { do: 'type', find: cell('Amount', 0), value: 2000, caption: 'Enter the amount.' },
    { do: 'choose', find: cell('Account', 1), value: accounts.accrued.id, caption: 'On the second line, choose the account for costs you still have to pay.' },
    { do: 'type', find: cell('Amount', 1), value: 2000, caption: 'Enter the same amount, so both sides are equal.' },
    { do: 'click', find: button('Create rule'), caption: 'Click Create rule.' },
    { do: 'choose', find: field('Period'), value: currentPeriodId, caption: 'At the end of the month, choose the period.' },
    { do: 'click', find: button('Run Period-End'), needs: PERMISSIONS.accountingAccrualsRun, caption: 'Click Run Period-End to record the cost.' },
    { do: 'point', find: button('Run Reversals'), caption: 'Next month, choose the new period and click Run Reversals to take it back out.' },
    { do: 'point', find: within('Recent Runs', textOf('Monthly rent')), caption: 'Everything you ran is listed here.' }
  ]
};

export const ledgerCheckTutorial = {
  id: 'check-ledger',
  title: 'Check that the ledger agrees',
  summary: 'Make sure your balances match the entries behind them.',
  permissions: [PERMISSIONS.accountingReconcileRun],
  createPractice() {
    const { reconciliation, integrity } = accounting;
    const thresholds = { defaultThreshold: 0.01, exactMatchTolerance: 0.005, thresholdsByAccountType: { ASSET: 0.01, LIABILITY: 0.01, EQUITY: 0.01, REVENUE: 0.01, EXPENSE: 0.01 } };
    const [period] = periods();
    const balance = (account, amount) => ({
      accountId: account.id, accountCode: account.code, accountName: account.name, accountTypeName: account.category_name, glBalance: amount, recomputedBalance: amount,
      balanceDifference: 0, materialityThreshold: 0.01, technicalMatch: true, isMatch: true, isCorrectable: false
    });
    const done = { runId: id('integrity'), status: 'passed', counts: { info: 0, warning: 0, error: 0, critical: 0 }, findingCount: 0, checksRun: 9, findings: [] };
    let latest = null;
    return practice([
      get(integrity.latest, () => ({ data: latest })),
      post(integrity.run, () => { latest = done; return { data: done }; }),
      get(accounting.policy.effective(), () => ({ data: null })),
      get(reconciliation.policy, () => ({ data: thresholds })),
      get(reconciliation.history(), () => ({ data: [] })),
      get(reconciliation.period(), () => ({
        data: {
          periodId: period.id, periodCode: period.code, periodStatus: 'open', ok: true, warnings: [], policy: thresholds,
          summary: { accountsCompared: 3, mismatches: 0, exactMismatches: 0, correctableAccounts: 0, totalVariance: 0 },
          diffs: [balance(accounts.bank, 24600), balance(accounts.receivable, 1150), balance(accounts.payable, -690)]
        }
      }))
    ]);
  },
  tryIt: { label: 'Check my ledger', to: ROUTES.accountingReconciliation },
  doneMessage: 'You have seen how to check your ledger. Do this before you close a period.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.accountingReconciliation), caption: 'Open Reconciliation from the side menu.' },
    { do: 'click', find: button('Run integrity checks'), caption: 'Click Run integrity checks. The app checks journals, customer and vendor balances, stock and bank entries.' },
    { do: 'point', find: textOf('passed'), caption: 'Passed means nothing is wrong. Any problem is listed here with a reason.' },
    { do: 'choose', find: field('Accounting Period'), value: currentPeriodId, caption: 'Now choose a period to compare account by account.' },
    { do: 'point', find: row(accounts.bank.name), caption: 'Each account shows its stored balance next to the total of its entries. They should be the same.' },
    { do: 'point', find: button('Investigate'), caption: 'If one is different, click the search button to see its entries. A button to correct small differences then appears at the top.' }
  ]
};

const csv = ['code,name,accountTypeCode', '6400,Internet,EXPENSE', '6410,Security,EXPENSE'].join('\n');

export const importExportTutorial = {
  id: 'import-export',
  title: 'Import and export data',
  summary: 'Bring in a list of accounts from a file, then download a report.',
  permissions: [PERMISSIONS.accountingImportsRun],
  createPractice() {
    return practice([
      post(accounting.imports.coa(), (_, url) => {
        const dryRun = String(url).includes('dryRun=true');
        const created = [{ code: '6400', name: 'Internet' }, { code: '6410', name: 'Security' }];
        return { data: { dryRun, createdCount: 2, errorCount: 0, created: dryRun ? created : created.map(({ code }) => ({ code, id: id(code) })), errors: [] } };
      })
    ]);
  },
  tryIt: { label: 'Import a real file', to: ROUTES.accountingImports },
  doneMessage: 'You have seen how to import accounts and where to download reports. Journals are imported in the same way.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.accountingImports), caption: 'Open Imports from the side menu.' },
    { do: 'type', find: field('Accounts file'), value: csv, instant: true, caption: 'Choose your CSV file, or paste its contents here. The first line names the columns.' },
    { do: 'click', find: button('Check accounts'), caption: 'Click Check accounts. This saves nothing.' },
    { do: 'point', find: textOf('2 accounts ready to import. Nothing has been saved yet.'), caption: 'Any problem is listed here with its line number.' },
    { do: 'choose', find: field('What to do'), value: 'import', caption: 'When the file is right, switch to Import and save.' },
    { do: 'click', find: button('Import accounts'), caption: 'Click Import accounts.' },
    { do: 'point', find: textOf('2 accounts added.'), caption: 'The accounts are in your chart of accounts.' },
    { do: 'click', find: sideLink(ROUTES.accountingExports), needs: PERMISSIONS.accountingExportsRun, caption: 'To take data out, open Exports.' },
    { do: 'choose', find: field('Period'), value: currentPeriodId, caption: 'Choose the period.' },
    { do: 'choose', find: field('File type'), value: 'xlsx', caption: 'Choose the kind of file you want.' },
    { do: 'point', find: button('Export trial balance'), caption: 'Click one of these to download the report.' }
  ]
};
