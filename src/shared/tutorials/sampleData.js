import { endpoints } from '../api/endpoints.js';
import { getBaseCurrency } from '../utils/baseCurrency.js';
import { createPracticeHttp } from './practiceApi.js';

/*
 * The sample company every tutorial runs on. Ids start with `practice-`, which
 * is how the player spots a sample page after a reload.
 */

const DAY_MS = 86_400_000;
export const isoDay = (offset = 0) => new Date(Date.now() + offset * DAY_MS).toISOString().slice(0, 10);
export const now = () => new Date().toISOString();
export const id = (name) => `practice-${name}`;
export const byId = (rows, wanted) => rows.find((entry) => entry.id === wanted);

/** The calendar month `offset` months from now, as an accounting period. */
function month(offset, status) {
  const today = new Date();
  const first = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + offset, 1));
  const last = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + offset + 1, 0));
  const start = first.toISOString().slice(0, 10);
  return { id: id(`period${offset}`), code: start.slice(0, 7), status, start_date: start, end_date: last.toISOString().slice(0, 10) };
}
export const periods = () => [month(0, 'open'), month(-1, 'open'), month(-2, 'closed')];
export const nextPeriod = () => month(1, 'open');
export const currentPeriodId = id('period0');
export const lastPeriodId = id('period-1');

const account = (key, code, name, type, category) => ({
  id: id(key), code, name, account_type_code: type, accountTypeCode: type, category_name: category, status: 'active', is_postable: true, isPostable: true
});
export const accounts = {
  bank: account('bank', '1010', 'Main Bank Account', 'ASSET', 'Cash and bank'),
  cash: account('cash', '1000', 'Cash on Hand', 'ASSET', 'Cash and bank'),
  savings: account('savings', '1020', 'Savings Account', 'ASSET', 'Cash and bank'),
  receivable: account('receivable', '1100', 'Trade Receivables', 'ASSET', 'Receivables'),
  stock: account('stock', '1200', 'Inventory', 'ASSET', 'Inventory'),
  equipment: account('equipment', '1500', 'Office Equipment', 'ASSET', 'Fixed assets'),
  accumulatedDepreciation: account('accumulated-depreciation', '1590', 'Accumulated Depreciation', 'ASSET', 'Fixed assets'),
  rightOfUse: account('right-of-use', '1550', 'Right-of-use Assets', 'ASSET', 'Fixed assets'),
  contractAsset: account('contract-asset', '1150', 'Contract Assets', 'ASSET', 'Receivables'),
  lossAllowance: account('loss-allowance', '1190', 'Allowance for Credit Losses', 'ASSET', 'Receivables'),
  deferredTaxAsset: account('deferred-tax-asset', '1700', 'Deferred Tax Asset', 'ASSET', 'Taxes'),
  payable: account('payable', '2000', 'Trade Payables', 'LIABILITY', 'Payables'),
  accrued: account('accrued', '2050', 'Accrued Expenses', 'LIABILITY', 'Payables'),
  vat: account('vat', '2100', 'VAT Payable', 'LIABILITY', 'Taxes'),
  salariesPayable: account('salaries-payable', '2200', 'Salaries Payable', 'LIABILITY', 'Payroll'),
  leaseLiability: account('lease-liability', '2300', 'Lease Liability', 'LIABILITY', 'Loans'),
  contractLiability: account('contract-liability', '2350', 'Contract Liabilities', 'LIABILITY', 'Payables'),
  deferredTaxLiability: account('deferred-tax-liability', '2700', 'Deferred Tax Liability', 'LIABILITY', 'Taxes'),
  capital: account('capital', '3000', 'Owner Capital', 'EQUITY', 'Equity'),
  sales: account('sales', '4000', 'Sales Revenue', 'REVENUE', 'Income'),
  services: account('services', '4100', 'Service Income', 'REVENUE', 'Income'),
  disposalGain: account('disposal-gain', '4900', 'Gain on Sale of Assets', 'REVENUE', 'Other income'),
  costOfSales: account('cost-of-sales', '5000', 'Cost of Sales', 'EXPENSE', 'Cost of sales'),
  rent: account('rent', '6000', 'Rent', 'EXPENSE', 'Operating expenses'),
  badDebts: account('bad-debts', '6050', 'Bad Debts', 'EXPENSE', 'Operating expenses'),
  bankCharges: account('bank-charges', '6060', 'Bank Charges', 'EXPENSE', 'Operating expenses'),
  depreciation: account('depreciation', '6070', 'Depreciation', 'EXPENSE', 'Operating expenses'),
  disposalLoss: account('disposal-loss', '6080', 'Loss on Sale of Assets', 'EXPENSE', 'Operating expenses'),
  travel: account('travel', '6100', 'Transport and Travel', 'EXPENSE', 'Operating expenses'),
  supplies: account('supplies', '6200', 'Office Supplies', 'EXPENSE', 'Operating expenses'),
  salaries: account('salaries', '6300', 'Salaries', 'EXPENSE', 'Payroll'),
  interest: account('interest', '7000', 'Interest Expense', 'EXPENSE', 'Finance costs'),
  deferredTax: account('deferred-tax', '8000', 'Deferred Tax Expense', 'EXPENSE', 'Taxes')
};
export const accountList = Object.values(accounts);

export const terms = [{ id: id('terms'), code: 'NET30', name: 'Net 30', net_days: 30, status: 'active' }];
export const methods = [
  { id: id('transfer'), code: 'BANK', name: 'Bank transfer', status: 'active', default_account_id: accounts.bank.id },
  { id: id('cash-method'), code: 'CASH', name: 'Cash', status: 'active', default_account_id: accounts.cash.id }
];
export const taxCodes = [{ id: id('tax'), code: 'SAMPLE', name: 'Sample tax 15%', rate: 15, tax_type: 'VAT', direction: 'both', status: 'active' }];

const partner = (key, type, name) => ({
  id: id(key), type, name, code: key.toUpperCase(), status: 'active', payment_terms_id: terms[0].id, email: 'accounts@example.com', phone: '024 000 0000'
});
export const customers = [partner('customer-1', 'customer', 'Sunrise Stores (sample)'), partner('customer-2', 'customer', 'Harbour Foods (sample)')];
export const vendors = [partner('vendor-1', 'vendor', 'City Supplies (sample)'), partner('vendor-2', 'vendor', 'Quick Transport (sample)')];
export const partners = [...customers, ...vendors];

export const warehouses = [{ id: id('warehouse'), code: 'MAIN', name: 'Main Warehouse', status: 'active', is_active: true }];
export const items = [
  { id: id('item-1'), sku: 'CHR-01', name: 'Office Chair', unit_code: 'EA', status: 'active', is_active: true },
  { id: id('item-2'), sku: 'DSK-01', name: 'Office Desk', unit_code: 'EA', status: 'active', is_active: true }
];
export const bankAccounts = [{
  id: id('bank-account'), code: 'GCB-001', name: 'GCB Main Account', bank_name: 'GCB Bank', branch_name: 'Accra Main', currency_code: 'GHS',
  account_type: 'current', account_number_masked: '****1234', gl_account_id: accounts.bank.id, minimum_balance: '0.00', reconciliation_tolerance: '0.01', is_active: true
}, {
  id: id('bank-account-2'), code: 'ECO-002', name: 'Ecobank Savings', bank_name: 'Ecobank', branch_name: 'Osu', currency_code: 'GHS',
  account_type: 'savings', account_number_masked: '****5678', gl_account_id: accounts.savings.id, minimum_balance: '0.00', reconciliation_tolerance: '0.01', is_active: true
}];
export const currency = getBaseCurrency;

export const get = (path, reply) => ({ method: 'get', path, reply });
export const post = (path, reply) => ({ method: 'post', path, reply });
export const put = (path, reply) => ({ method: 'put', path, reply });
export const patch = (path, reply) => ({ method: 'patch', path, reply });

const param = (url, name) => new URLSearchParams(String(url).split('?')[1] ?? '').get(name);

/** Lists that many pages load. A tutorial's own routes come first and win. */
function commonRoutes() {
  const { partners: partnerPaths, paymentConfig } = endpoints.modules.business;
  return [
    get(endpoints.core.settings.onboarding.get, () => ({ required: false })),
    get(partnerPaths.list(), (_, url) => partners.filter((entry) => !param(url, 'type') || entry.type === param(url, 'type'))),
    ...partners.map((entry) => get(partnerPaths.detail(entry.id), () => entry)),
    ...partners.map((entry) => get(partnerPaths.taxProfile(entry.id), () => ({}))),
    get(paymentConfig.paymentTerms, () => terms),
    get(paymentConfig.paymentMethods, () => methods),
    get(endpoints.accounting.accounts.list(), () => accountList),
    get(endpoints.accounting.periods.list, periods),
    get(endpoints.accounting.periods.current, () => periods()[0]),
    get(endpoints.accounting.tax.codes(), () => taxCodes),
    get('/core/reference/currencies', () => [
      { code: 'GHS', name: 'Ghana cedi', symbol: 'GH₵' }, { code: 'USD', name: 'US dollar', symbol: '$' }
    ]),
    get('/modules/banking/accounts', () => bankAccounts),
    get('/modules/inventory/warehouses', () => warehouses),
    get('/modules/inventory/items', () => items)
  ];
}

export const practice = (routes) => createPracticeHttp([...routes, ...commonRoutes()]);

/**
 * Routes for a document that is created, submitted, approved and then issued or
 * posted, and can be voided. `present(body, state)` gives the detail page its
 * data. Use `startAt` for a document that already exists when the tutorial
 * starts, and `approval: false` for one that needs no approval.
 */
export function documentRoutes({ paths, documentId, last, present, startAt = 'draft', approval = true }) {
  let body = null;
  let status = startAt;
  const final = last === 'issue' ? 'issued' : 'posted';
  const state = () => {
    const finished = status === final || status === 'voided';
    return {
      status: finished ? status : 'draft',
      workflow_status: finished ? 'approved' : status,
      approval_required: approval, can_approve: true, can_reject: true, can_issue: true, can_post: true,
      workflow_document_id: approval ? id('workflow') : undefined
    };
  };
  const move = (to) => () => { status = to; return { id: documentId, status }; };
  return [
    post(paths.create, (sent) => { body = sent; status = 'draft'; return { id: documentId }; }),
    get(paths.detail(documentId), () => present(body, state())),
    post(paths.submitForApproval(documentId), move('submitted')),
    post(paths.approve(documentId), move('approved')),
    post(paths[last](documentId), move(final)),
    ...(paths.void ? [post(paths.void(documentId), move('voided'))] : [])
  ];
}
