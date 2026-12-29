import { PERMISSIONS } from '../../../app/constants/permissions.js';
import { ROUTES } from '../../../app/constants/routes.js';
import { accounts, byId, currentPeriodId, customers, get, id, isoDay, now, periods, post, practice } from '../sampleData.js';
import { button, field, inRow, row, sideLink, tab, textOf, textRow } from '../tutorialEngine.js';

const BASE = '/compliance';
const cents = (value) => Math.round(value * 100) / 100;
const monthsLater = (date, months) => {
  const day = new Date(date);
  day.setUTCMonth(day.getUTCMonth() + months);
  return day.toISOString().slice(0, 10);
};

/* ---- IFRS 16 ---- */
const LEASE = id('lease');
const leaseAccounts = {
  rou_asset_account_id: accounts.rightOfUse.id, lease_liability_account_id: accounts.leaseLiability.id, interest_expense_account_id: accounts.interest.id,
  depreciation_expense_account_id: accounts.depreciation.id, accumulated_depreciation_account_id: accounts.accumulatedDepreciation.id, cash_account_id: accounts.bank.id
};
function leaseSchedule(lease) {
  const count = Number(lease.term_months);
  const rate = Number(lease.annual_discount_rate) / 12;
  const payment = Number(lease.payment_amount);
  const liability = rate ? payment * (1 - (1 + rate) ** -count) / rate : payment * count;
  let opening = cents(liability);
  return Array.from({ length: count }, (_, index) => {
    const interest = cents(opening * rate);
    const closing = index === count - 1 ? 0 : cents(opening + interest - payment);
    const line = {
      id: id(`lease-line-${index}`), lease_id: LEASE, line_no: index + 1, due_date: monthsLater(lease.commencement_date, index + 1), opening_balance: opening,
      payment_amount: payment, interest_amount: interest, principal_amount: cents(opening - closing), closing_balance: closing, depreciation_amount: cents(liability / count)
    };
    opening = closing;
    return line;
  });
}

export const leaseTutorial = {
  id: 'record-lease',
  title: 'Record a lease (IFRS 16)',
  summary: 'Enter a rental contract, work out what you owe and post it.',
  page: ROUTES.complianceIFRS16,
  permissions: [PERMISSIONS.complianceIfrs16Read, PERMISSIONS.complianceIfrs16Manage],
  createPractice() {
    const path = `${BASE}/ifrs16`;
    let lease = null;
    let lines = [];
    const change = (changes, reply = {}) => () => { lease = { ...lease, ...changes }; return reply; };
    return practice([
      get(`${path}/settings`, () => ({
        ...leaseAccounts, default_term_months: 24, default_payments_per_year: 12, default_payment_timing: 'arrears', default_annual_discount_rate: '0.1800', default_notes_template: ''
      })),
      get(`${path}/leases`, () => ({ items: lease ? [lease] : [], limit: 50, offset: 0 })),
      post(`${path}/leases`, (body) => {
        const named = (key) => Object.values(accounts).find((account) => account.id === leaseAccounts[key])?.name;
        lease = {
          ...body, id: LEASE, status: 'draft', created_at: now(), rou_asset_account_name: named('rou_asset_account_id'), lease_liability_account_name: named('lease_liability_account_id'),
          interest_expense_account_name: named('interest_expense_account_id'), depreciation_expense_account_name: named('depreciation_expense_account_id'),
          accumulated_depreciation_account_name: named('accumulated_depreciation_account_id'), cash_account_name: named('cash_account_id')
        };
        return { id: LEASE, ...lease };
      }),
      get(`${path}/leases/${LEASE}`, () => ({
        lease, contract: { contract_reference: lease?.contract_reference, currency_code: lease?.currency_code }, assets: [], payments: [], modifications: [], schedule: lines, measurement_snapshots: []
      })),
      get(`${path}/leases/${LEASE}/schedule`, () => ({ lease_id: LEASE, lines })),
      ...['assets', 'payments', 'modifications', 'events', 'posting-ledger'].map((part) => get(`${path}/leases/${LEASE}/${part}`, () => [])),
      get(`${path}/reports/dashboard`, () => ({})),
      get(`${path}/reports/disclosures`, () => ({})),
      post(`${path}/leases/${LEASE}/submit`, change({ workflow_document_id: id('workflow'), submitted_at: now() })),
      post(`${path}/leases/${LEASE}/approve`, change({ approved_at: now() })),
      post(`${path}/leases/${LEASE}/schedule/generate`, () => { lines = leaseSchedule(lease); return { lines }; }),
      post(`${path}/leases/${LEASE}/initial-recognition/post`, change({ status: 'active', initial_recognition_date: isoDay(), initial_recognition_journal_id: id('lease-journal') }, { already_posted: false }))
    ]);
  },
  tryIt: { label: 'Record a real lease', to: ROUTES.complianceIFRS16 },
  doneMessage: 'You have seen how to record a lease. Each month, open it and click Post period.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.complianceIFRS16), caption: 'Open IFRS 16 (Leases) from the side menu.' },
    { do: 'click', find: button('New lease'), caption: 'Click New lease.' },
    { do: 'type', find: field('Lease code'), value: 'LS-001', caption: 'Give the lease a code.' },
    { do: 'type', find: field('Lease name'), value: 'Osu shop rent', caption: 'Name what you are renting.' },
    { do: 'type', find: field('Commencement date'), value: isoDay(), caption: 'Enter the day the lease starts.' },
    { do: 'type', find: field('Term (months)'), value: '24', caption: 'Enter how many months it runs.' },
    { do: 'type', find: field('Payment amount'), value: '3000', caption: 'Enter each payment.' },
    { do: 'point', find: field('Annual discount rate'), caption: 'This is your borrowing rate. 0.18 means 18%.' },
    { do: 'point', find: field('ROU asset account'), caption: 'The accounts come from Settings & defaults.' },
    { do: 'click', find: button('Create lease'), caption: 'Click Create lease.' },
    { do: 'click', find: inRow('Osu shop rent', button('Open')), caption: 'Open the lease from the register.' },
    { do: 'click', find: tab('Operations'), caption: 'Open Operations to see the next step.' },
    { do: 'click', find: button('Submit'), caption: 'Submit the lease for approval.' },
    { do: 'click', find: button('Approve'), caption: 'An approver approves it.' },
    { do: 'click', find: button('Generate schedule'), caption: 'Click Generate schedule.' },
    { do: 'click', find: button('Generate'), caption: 'Click Generate to split each payment into interest and principal.' },
    { do: 'click', find: button('Post initial recognition'), needs: PERMISSIONS.complianceIfrs16Post, caption: 'Now bring the lease into your books.' },
    { do: 'type', find: field('Entry date'), value: isoDay(), caption: 'Choose the date of the entry.' },
    { do: 'click', find: button('Post'), caption: 'Click Post.' },
    { do: 'click', find: tab('Schedule'), caption: 'Open Schedule.' },
    { do: 'point', find: textOf('Measurement schedule'), caption: 'Here is every payment with its interest and what you still owe.' }
  ]
};

/* ---- IFRS 15 ---- */
const CONTRACT = id('contract');

export const contractRevenueTutorial = {
  id: 'contract-revenue',
  title: 'Recognise revenue from a contract (IFRS 15)',
  summary: 'Record a customer contract and take its revenue month by month.',
  page: ROUTES.complianceIFRS15,
  permissions: [PERMISSIONS.complianceIfrs15Read, PERMISSIONS.complianceIfrs15Manage],
  createPractice() {
    const path = `${BASE}/ifrs15`;
    const one = `${path}/contracts/${CONTRACT}`;
    let contract = null;
    let approval = 'submitted';
    const obligations = [];
    const events = [];
    const ledger = [];
    let lines = [];
    const log = (event_type) => events.unshift({ id: id(`event-${events.length}`), event_type, occurred_at: now() });
    const total = (key) => lines.reduce((sum, line) => sum + Number(line[key]), 0);
    return practice([
      get(`${path}/settings`, () => ({
        revenue_account_id: accounts.services.id, contract_asset_account_id: accounts.contractAsset.id, contract_liability_account_id: accounts.contractLiability.id,
        default_billing_account_id: accounts.receivable.id, rounding_decimals: 2
      })),
      get(`${path}/contracts`, () => (contract ? [{ ...contract, business_partner_name: byId(customers, contract.business_partner_id)?.name, scheduled_total: total('scheduled_amount'), recognized_total: total('recognized_amount') }] : [])),
      post(`${path}/contracts`, (body) => {
        contract = { ...body, id: CONTRACT, status: 'draft', workflow_document_id: null, created_at: now() };
        log('CONTRACT_CREATED');
        return contract;
      }),
      get(one, () => ({ contract, obligations, balances: { scheduled_total: total('scheduled_amount'), recognized_total: total('recognized_amount') }, events })),
      get(`${one}/schedule`, () => ({ lines })),
      get(`${one}/costs`, () => ({ costs: [] })),
      ...['modifications', 'variable-consideration', 'financing-terms'].map((part) => get(`${one}/${part}`, () => [])),
      get(`${one}/posting-ledger`, () => ledger),
      get(`${one}/events`, () => events),
      get(`/workflow/documents/${id('workflow')}`, () => ({ document: { id: id('workflow'), status: approval }, versions: [], approvals: [] })),
      post(`${one}/obligations`, (body) => { obligations.push({ ...body, id: id('obligation') }); log('OBLIGATION_ADDED'); return obligations[0]; }),
      post(`${one}/submit-for-approval`, () => { contract = { ...contract, workflow_document_id: id('workflow') }; log('WORKFLOW_SUBMITTED'); return { contract }; }),
      post(`${one}/approve`, () => { approval = 'approved'; log('WORKFLOW_APPROVED'); return {}; }),
      post(`${one}/activate`, () => { contract = { ...contract, status: 'active' }; log('CONTRACT_ACTIVATED'); return { ok: true, status: 'active' }; }),
      post(`${one}/schedule/generate`, () => {
        const covered = periods().slice(0, 2).reverse();
        lines = covered.map((period) => ({
          id: id(`line-${period.id}`), obligation_id: id('obligation'), period_id: period.id, recognition_date: period.end_date,
          scheduled_amount: Number(contract.transaction_price) / covered.length, recognized_amount: 0, status: 'scheduled'
        }));
        log('SCHEDULE_GENERATED');
        return { ok: true, lines_created: lines.length };
      }),
      post(`${one}/post`, (body) => {
        lines = lines.map((line) => (line.period_id === body.period_id ? { ...line, recognized_amount: line.scheduled_amount, status: 'posted' } : line));
        ledger.unshift({ id: id('posting'), period_id: body.period_id, event_type: 'REVENUE_POSTED', posted_at: now() });
        log('REVENUE_POSTED');
        return { ok: true };
      })
    ]);
  },
  tryIt: { label: 'Record a real contract', to: ROUTES.complianceIFRS15 },
  doneMessage: 'You have seen how to take revenue from a contract. Post the next period when you reach it.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.complianceIFRS15), caption: 'Open IFRS 15 (Revenue) from the side menu.' },
    { do: 'click', find: button('New contract'), caption: 'Click New contract.' },
    { do: 'type', find: field('Contract code'), value: 'CON-001', caption: 'Give the contract a code.' },
    { do: 'choose', find: field('Customer'), value: customers[0].id, caption: 'Choose the customer.' },
    { do: 'type', find: field('Contract date'), value: isoDay(), caption: 'Enter the date it was signed.' },
    { do: 'type', find: field('Transaction price'), value: '12000', caption: 'Enter the full contract price.' },
    { do: 'choose', find: field('Billing policy'), value: 'UPFRONT', caption: 'Say when you bill. Upfront bills it all at the start.' },
    { do: 'click', find: button('Create contract'), caption: 'Click Create contract.' },
    { do: 'click', find: tab('Obligations'), caption: 'Open Obligations.' },
    { do: 'click', find: button('Add obligation'), caption: 'Add what you promised the customer.' },
    { do: 'type', find: field('Description'), value: 'Two months of support', caption: 'Describe the promise.' },
    { do: 'choose', find: field('Obligation type'), value: 'OVER_TIME', caption: 'Say whether you deliver it over time or all at once.' },
    { do: 'type', find: field('Standalone selling price'), value: '12000', caption: 'Enter what it sells for on its own.' },
    { do: 'type', find: field('Start date'), value: periods()[1].start_date, caption: 'Enter when the work starts.' },
    { do: 'type', find: field('End date'), value: periods()[0].end_date, caption: 'Enter when it ends.' },
    { do: 'click', find: button('Save obligation'), caption: 'Click Save obligation.' },
    { do: 'point', find: row('Two months of support'), caption: 'The promise is on the contract.' },
    { do: 'click', find: button('Submit'), caption: 'Submit the contract for approval.' },
    { do: 'click', find: button('Approve'), caption: 'An approver approves it.' },
    { do: 'click', find: button('Activate'), caption: 'Activate the contract.' },
    { do: 'click', find: button('Generate schedule'), caption: 'Click Generate schedule.' },
    { do: 'click', find: button('Generate'), caption: 'Click Generate to spread the price over the periods.' },
    { do: 'click', find: tab('Schedule'), caption: 'Open Schedule to see the revenue for each period.' },
    { do: 'click', find: button('Post revenue'), needs: PERMISSIONS.complianceIfrs15Post, caption: 'Click Post revenue.' },
    { do: 'choose', find: field('Accounting period'), value: currentPeriodId, caption: 'Choose the period.' },
    { do: 'click', find: button('Post revenue'), caption: 'Click Post revenue to record it.' },
    { do: 'point', find: row('Posted'), caption: 'This period is posted. The rest waits for its own period.' }
  ]
};

/* ---- IFRS 9 ---- */
const MODEL = id('ecl-model');
const RUN = id('ecl-run');

export const creditLossTutorial = {
  id: 'credit-losses',
  title: 'Calculate expected credit losses (IFRS 9)',
  summary: 'Work out how much customer debt you may not collect.',
  page: ROUTES.complianceIFRS9,
  permissions: [PERMISSIONS.complianceIfrs9Read, PERMISSIONS.complianceIfrs9Manage],
  createPractice() {
    const path = `${BASE}/ifrs9`;
    let model = null;
    let run = null;
    const bands = [];
    const owed = [[customers[0], 0, 20000], [customers[1], 45, 8000]];
    const lines = () => owed.flatMap(([customer, daysLate, amount], index) => {
      const band = bands.find((entry) => daysLate >= entry.days_past_due_from && (entry.days_past_due_to == null || daysLate <= entry.days_past_due_to));
      return band ? [{
        id: id(`ecl-line-${index}`), customer_id: customer.id, customer_name: customer.name, bucket_label: band.label, stage: daysLate > 30 ? 2 : 1, days_past_due_from: band.days_past_due_from,
        days_past_due_to: band.days_past_due_to, loss_rate: band.loss_rate, exposure_amount: amount, ecl_amount: cents(amount * band.loss_rate), invoice_count: 1, contract_asset_count: 0
      }] : [];
    });
    return practice([
      get(`${path}/settings`, () => ({
        loss_allowance_account_id: accounts.lossAllowance.id, impairment_expense_account_id: accounts.badDebts.id, default_model_id: null, rounding_decimals: 2,
        stage2_threshold_days: 30, stage3_threshold_days: 90, default_lgd: 0.45, annual_discount_rate: 0.1, model_change_approval_required: false
      })),
      get(`${path}/ecl-models`, () => (model ? [{ ...model, bucket_count: bands.length }] : [])),
      post(`${path}/ecl-models`, (body) => { model = { ...body, id: MODEL, code: body.code || 'ECL-01', status: 'active', bucket_count: 0, parameter_count: 0, created_at: now() }; return model; }),
      post(`${path}/ecl-models/${MODEL}/buckets`, (body) => { bands.push({ ...body, id: id(`band-${bands.length}`) }); return bands.at(-1); }),
      get(`${path}/ecl/runs`, () => (run ? [run] : [])),
      get(`${path}/ecl/runs/${RUN}`, () => ({ run, lines: lines() })),
      post(`${path}/ecl/compute`, (body) => {
        const period = byId(periods(), body.period_id);
        const sum = (key) => lines().reduce((total, line) => total + line[key], 0);
        run = {
          id: RUN, period_id: body.period_id, period_code: period.code, as_of_date: period.end_date, model_id: MODEL, model_code: model.code, model_name: model.name, approach: 'SIMPLIFIED',
          status: 'computed', total_exposure: sum('exposure_amount'), total_ecl: sum('ecl_amount'), prior_posted_ecl: 0, delta_allowance: sum('ecl_amount'), created_at: now()
        };
        return { run, lines: lines() };
      }),
      post(`${path}/ecl/runs/${RUN}/finalize`, () => { run = { ...run, status: 'finalized', finalized_at: now() }; return run; }),
      post(`${path}/ecl/post`, () => { run = { ...run, status: 'posted', posted_at: now(), journal_entry_id: id('ecl-journal') }; return { run_id: RUN, journal_id: id('ecl-journal') }; }),
      get(`${path}/macro-scenarios`, () => []),
      get(`${path}/sicr-triggers`, () => []),
      get(`${path}/model-changes`, () => []),
      get(`${path}/reports/disclosures`, () => ({ breakdown: { by_stage: [], by_bucket: [], top_counterparties: [] } })),
      get(`${path}/reports/allowance-movement`, () => ({ opening_allowance: 0, additions: 0, releases: 0, closing_allowance: 0 }))
    ]);
  },
  tryIt: { label: 'Calculate the real losses', to: ROUTES.complianceIFRS9 },
  doneMessage: 'You have seen how to work out expected losses. Repeat the calculation at the end of each period.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.complianceIFRS9), caption: 'Open IFRS 9 (ECL) from the side menu.' },
    { do: 'click', find: tab('Models'), caption: 'Open Models.' },
    { do: 'click', find: button('New model'), caption: 'Click New model.' },
    { do: 'type', find: field('Name'), value: 'Trade customers', caption: 'Name the model.' },
    { do: 'choose', find: field('Model type'), value: 'SIMPLIFIED', caption: 'Simplified suits ordinary customer debts.' },
    { do: 'click', find: button('Create'), caption: 'Click Create.' },
    { do: 'click', find: inRow('Trade customers', button('Add overdue band')), caption: 'Click the plus on its row to add an overdue band.' },
    { do: 'type', find: field('Label'), value: 'Up to 30 days', caption: 'Name the band.' },
    { do: 'type', find: field('Days past due to'), value: '30', caption: 'It covers debts up to 30 days late.' },
    { do: 'type', find: field('Loss rate'), value: '0.02', caption: 'Enter the share you expect to lose. 0.02 means 2%.' },
    { do: 'click', find: button('Save band'), caption: 'Click Save band.' },
    { do: 'click', find: inRow('Trade customers', button('Add overdue band')), caption: 'Add a second band for older debts.' },
    { do: 'type', find: field('Label'), value: 'Over 30 days', caption: 'Name the second band.' },
    { do: 'type', find: field('Days past due from'), value: '31', caption: 'It starts at 31 days late.' },
    { do: 'type', find: field('Loss rate'), value: '0.15', caption: 'Older debts are riskier, so use a higher rate.' },
    { do: 'click', find: button('Save band'), caption: 'Save the second band.' },
    { do: 'click', find: button('Compute ECL'), caption: 'Click Compute ECL.' },
    { do: 'choose', find: field('Period'), value: currentPeriodId, caption: 'Choose the period.' },
    { do: 'choose', find: field('Model'), value: MODEL, caption: 'Choose the model.' },
    { do: 'click', find: button('Compute'), caption: 'Click Compute.' },
    { do: 'click', find: tab('Runs'), caption: 'Open Runs to see the result.' },
    { do: 'point', find: textRow('Total ECL'), caption: 'This is what you may not collect.' },
    { do: 'click', find: button('Finalize'), caption: 'If it looks right, click Finalize.' },
    { do: 'click', find: button('Finalize'), caption: 'Confirm to lock the figures.' },
    { do: 'click', find: button('Post'), needs: PERMISSIONS.complianceIfrs9Post, caption: 'Click Post.' },
    { do: 'choose', find: field('Posting period'), value: currentPeriodId, caption: 'Choose the period to post in.' },
    { do: 'click', find: button('Post'), caption: 'Click Post to record the allowance.' },
    { do: 'point', find: row('Trade customers'), caption: 'The allowance is now in your books.' }
  ]
};

/* ---- IAS 12 ---- */
const TAX_RUN = id('deferred-run');
const RATE_SET = id('rate-set');
const TAX_RATE = 0.25;

export const deferredTaxTutorial = {
  id: 'deferred-tax',
  title: 'Calculate deferred tax (IAS 12)',
  summary: 'Record where your books and tax return differ, and post the tax effect.',
  page: ROUTES.complianceIAS12,
  permissions: [PERMISSIONS.complianceIas12Read, PERMISSIONS.complianceIas12Manage],
  createPractice() {
    const path = `${BASE}/ias12`;
    const category = { id: id('difference-category'), code: 'PPE', name: 'Property and equipment', status: 'active' };
    const differences = [];
    let run = null;
    const balances = () => {
      const effect = (type) => cents(differences.filter((entry) => entry.diff_type === type).reduce((sum, entry) => sum + Math.abs(entry.difference) * TAX_RATE, 0));
      const asset = effect('DEDUCTIBLE');
      const liability = effect('TAXABLE');
      return { opening_dta: 0, opening_dtl: 0, closing_dta: asset, closing_dtl: liability, movement_dta: asset, movement_dtl: liability, deferred_tax_expense: liability - asset };
    };
    return practice([
      get(`${path}/settings`, () => ({
        default_authority_id: id('authority'), default_rate_set_id: RATE_SET, deferred_tax_asset_account_id: accounts.deferredTaxAsset.id,
        deferred_tax_liability_account_id: accounts.deferredTaxLiability.id, deferred_tax_expense_account_id: accounts.deferredTax.id, rounding_decimals: 2
      })),
      get(`${path}/authorities`, () => [{ id: id('authority'), code: 'SAMPLE', name: 'Sample tax office', country_code: 'GH', status: 'active' }]),
      get(`${path}/rate-sets`, () => [{ id: RATE_SET, authority_id: id('authority'), authority_name: 'Sample tax office', code: 'CIT', name: 'Company tax', status: 'active' }]),
      get(`${path}/rate-sets/${RATE_SET}/lines`, () => [{ id: id('rate-line'), effective_from: `${new Date().getFullYear()}-01-01`, effective_to: null, rate: TAX_RATE }]),
      get(`${path}/temp-difference-categories`, () => [category]),
      get(`${path}/temp-differences`, () => differences),
      post(`${path}/temp-differences`, (body) => {
        differences.push({ ...body, id: id('difference'), category_name: category.name, difference: body.carrying_amount - body.tax_base, created_at: now() });
        return differences.at(-1);
      }),
      get(`${path}/deferred-tax/runs`, () => (run ? [run] : [])),
      get(`${path}/deferred-tax/runs/${TAX_RUN}`, () => ({ ...run, balances: balances(), lines: [] })),
      post(`${path}/deferred-tax/compute`, (body) => {
        run = { run_id: TAX_RUN, period_id: body.period_id, rate_set_id: RATE_SET, effective_rate: TAX_RATE, run_status: 'draft', run_type: 'original', created_at: now() };
        return { run_id: TAX_RUN };
      }),
      post(`${path}/deferred-tax/runs/${TAX_RUN}/finalize`, () => { run = { ...run, run_status: 'final', finalized_at: now() }; return { ok: true }; }),
      post(`${path}/deferred-tax/post`, () => { run = { ...run, run_status: 'posted', posted_at: now() }; return { ok: true, journal_id: id('tax-journal') }; })
    ]);
  },
  tryIt: { label: 'Calculate the real figure', to: ROUTES.complianceIAS12 },
  doneMessage: 'You have seen how to work out deferred tax. Repeat it at the end of each period.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.complianceIAS12), caption: 'Open IAS 12 (Taxes) from the side menu.' },
    { do: 'click', find: tab('Rates and categories'), caption: 'Open Rates and categories.' },
    { do: 'point', find: row('Company tax'), caption: 'Set your tax rate here once. This sample uses 25%.' },
    { do: 'click', find: tab('Temporary differences'), caption: 'Open Temporary differences.' },
    { do: 'choose', find: field('Period'), value: currentPeriodId, caption: 'Choose the period.' },
    { do: 'click', find: button('Add'), caption: 'Click Add.' },
    { do: 'choose', find: field('Category'), value: id('difference-category'), caption: 'Choose what the difference is about.' },
    { do: 'choose', find: field('Difference type'), value: 'TAXABLE', caption: 'Taxable means more tax later. Deductible means less.' },
    { do: 'type', find: field('Carrying amount'), value: '50000', caption: 'Enter the value in your books.' },
    { do: 'type', find: field('Tax base'), value: '30000', caption: 'Enter the value the tax office uses.' },
    { do: 'click', find: button('Save'), caption: 'Click Save.' },
    { do: 'point', find: row('Property and equipment'), caption: 'The difference is recorded.' },
    { do: 'click', find: button('Compute deferred tax'), caption: 'Click Compute deferred tax.' },
    { do: 'choose', find: field('Period'), value: currentPeriodId, caption: 'Choose the period to work out.' },
    { do: 'choose', find: field('Rate set'), value: RATE_SET, caption: 'Choose the tax rate.' },
    { do: 'click', find: button('Run'), caption: 'Click Run.' },
    { do: 'point', find: textRow('Deferred tax liability'), caption: 'This is the tax you will pay later.' },
    { do: 'click', find: button('Finalize'), caption: 'If it looks right, click Finalize.' },
    { do: 'click', find: button('Post'), needs: PERMISSIONS.complianceIas12Post, caption: 'Click Post.' },
    { do: 'choose', find: field('Period'), value: currentPeriodId, caption: 'Choose the period to post in.' },
    { do: 'click', find: button('Post'), caption: 'Click Post to record it.' },
    { do: 'point', find: row('Company tax'), caption: 'The deferred tax is now in your books.' }
  ]
};
