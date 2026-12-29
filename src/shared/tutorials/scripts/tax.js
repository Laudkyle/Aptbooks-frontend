import { PERMISSIONS } from '../../../app/constants/permissions.js';
import { ROUTES } from '../../../app/constants/routes.js';
import { endpoints } from '../../api/endpoints.js';
import { accounts, customers, get, id, isoDay, periods, post, practice, put, vendors } from '../sampleData.js';
import { button, field, pageLink, row, sideLink, textOf, within } from '../tutorialEngine.js';

const { tax } = endpoints.accounting;
const code = (key, name, rate) => ({ id: id(key), code: key, name, rate, tax_type: 'VAT', tax_category: 'standard', direction: 'both', status: 'active' });

export const setUpTaxTutorial = {
  id: 'set-up-tax',
  title: 'Set up taxes',
  summary: 'Install the Ghana tax settings, add your registration and choose the tax accounts.',
  page: ROUTES.accountingTaxConfiguration,
  permissions: [PERMISSIONS.taxRead, PERMISSIONS.taxManage],
  createPractice() {
    let installed = false;
    const registrations = [];
    let settings = {};
    return practice([
      get(tax.workspace, () => ({})),
      get(tax.countryPacks(), () => [{ id: id('pack'), pack_code: 'GH-TAX-2026-COMPLETE', country_code: 'GH', name: 'Ghana tax settings', version_no: 1, status: installed ? 'installed' : 'available' }]),
      post(tax.countryPackInstall, () => { installed = true; return { installedCounts: { taxCodes: 3 } }; }),
      get(tax.codes(), () => (installed ? [code('VAT', 'Value added tax', 15), code('NHIL', 'National health insurance levy', 2.5), code('GETFUND', 'GETFund levy', 2.5)] : [])),
      get(tax.jurisdictions, () => (installed ? [{ id: id('jurisdiction'), code: 'GH', name: 'Ghana', country_code: 'GH' }] : [])),
      get(tax.registrations(), () => registrations),
      post(tax.registrationCreate, (body) => {
        registrations.push({ id: id('registration'), registration_no: body.registrationNumber, legal_entity_name: body.legalEntityName, filing_frequency: body.filingFrequency, effective_from: body.effectiveFrom, registration_type: 'VAT' });
        return registrations[0];
      }),
      get(tax.settingsGet, () => ({ data: settings })),
      put(tax.settingsPut, (body) => { settings = { output_tax_account_id: body.outputTaxAccountId, input_tax_account_id: body.inputTaxAccountId, default_tax_code_id: body.defaultTaxCodeId }; return { data: settings }; })
    ]);
  },
  tryIt: { label: 'Set up my taxes', to: ROUTES.accountingTaxConfiguration },
  doneMessage: 'You have seen how to set up taxes. The tax codes can now be chosen on invoices and bills.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.accountingTax), caption: 'Open Taxes from the side menu.' },
    { do: 'click', find: pageLink(ROUTES.accountingTaxConfiguration), caption: 'Choose the setup section.' },
    { do: 'click', find: button('Automation & packs'), caption: 'Open Automation & packs. It has ready-made tax settings.' },
    { do: 'click', find: button('Install Ghana defaults'), caption: 'Click Install Ghana defaults. This adds the usual Ghana tax codes for you.' },
    { do: 'click', find: button('Codes'), caption: 'Open Codes to see what was added.' },
    { do: 'point', find: within('Tax codes register', row('NHIL')), caption: 'The codes are here with their rates. You can add your own above if you need more.' },
    { do: 'click', find: button('Registrations'), caption: 'Open Registrations.' },
    { do: 'type', find: field('Registration number'), value: 'C0000000000', caption: 'Enter your tax identification number.' },
    { do: 'type', find: field('Legal entity'), value: 'Sample Company Ltd', caption: 'Enter the name the business is registered under.' },
    { do: 'click', find: button('Create registration'), caption: 'Click Create registration.' },
    { do: 'click', find: button('Settings'), caption: 'Open Settings to choose where tax is recorded.' },
    { do: 'choose', find: field('Output tax account'), value: accounts.vat.id, caption: 'Choose the account for tax you charge customers.' },
    { do: 'choose', find: field('Input tax account'), value: accounts.vat.id, caption: 'Choose the account for tax you pay vendors.' },
    { do: 'click', find: button('Save settings'), caption: 'Click Save settings.' }
  ]
};

const transaction = (key, number, partner, direction, taxable, amount) => ({
  row_key: key, document_date: isoDay(-8), document_no: number, entity_type: direction === 'output' ? 'invoice' : 'bill', partner_name: partner.name,
  tax_code: 'VAT', tax_code_name: 'Value added tax', direction, signed_taxable_amount: taxable, signed_tax_amount: amount, signed_recoverable_amount: direction === 'input' ? amount : '0.00'
});
const box = (key, label, direction, taxable, amount) => ({ row_key: key, box_code: key, label, direction, taxable_amount: taxable, tax_amount: amount, transaction_count: 1 });

const wrapped = (data) => ({ data });

export const vatReturnTutorial = {
  id: 'vat-return',
  title: 'Prepare the VAT return',
  summary: 'Work out the VAT you owe for the month and check it against your books.',
  page: ROUTES.accountingTaxVatReturn,
  permissions: [PERMISSIONS.taxRead, PERMISSIONS.reportingTaxRead],
  createPractice: () => practice([
    get(tax.workspace, () => ({})),
    get(endpoints.reporting.tax.ghanaVatReturn({}), () => wrapped({
      totals: {
        taxable_amount: '10000.00', output_tax: '2000.00', input_tax: '800.00', nonrecoverable_input_tax: '0.00', net_tax_payable_before_vat_withholding_credit: '1200.00',
        vat_withholding_credit: '0.00', net_tax_payable: '1200.00', imported_services_output_tax: '0.00', imported_services_recoverable_input_tax: '0.00'
      },
      coverage: { transaction_count: 2 },
      componentTotals: { VAT: '900.00', NHIL: '150.00', GETFUND: '150.00' },
      vatWithholdingCredits: { amount: '0.00', certificateCount: 0 },
      boxes: [box('OUT', 'Sales and tax charged', 'output', '10000.00', '2000.00'), box('IN', 'Purchases and tax paid', 'input', '4000.00', '800.00')],
      transactions: [transaction('a', 'INV-0002', customers[0], 'output', '10000.00', '1500.00'), transaction('b', 'BILL-0001', vendors[0], 'input', '4000.00', '600.00')]
    })),
    get(endpoints.reporting.tax.ghanaVatReconciliation({}), () => wrapped({
      status: 'balanced', transactionCount: 2, difference: '0.00', sourceTotals: { outputTax: '2000.00', inputTax: '800.00' }, issues: [],
      ghanaComponentTotals: { VAT: '900.00', NHIL: '150.00', GETFUND: '150.00' },
      glTotals: { netAmount: '-1200.00', accounts: [{ id: id('gl'), account_code: accounts.vat.code, account_name: accounts.vat.name, debit_total: '800.00', credit_total: '2000.00', net_amount: '-1200.00' }] }
    }))
  ]),
  tryIt: { label: 'Open my VAT return', to: ROUTES.accountingTaxVatReturn },
  doneMessage: 'You have seen how to prepare the VAT return. Check the figures here first, then enter them on the GRA portal when you file.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.accountingTax), caption: 'Open Taxes from the side menu.' },
    { do: 'click', find: pageLink(ROUTES.accountingTaxVat), caption: 'Choose the VAT section.' },
    { do: 'click', find: pageLink(ROUTES.accountingTaxVatReturn), caption: 'Open VAT return.' },
    { do: 'type', find: field('From'), value: periods()[0].start_date, caption: 'Set the first day of the month you are filing.' },
    { do: 'type', find: field('To'), value: periods()[0].end_date, caption: 'Set the last day. The figures update by themselves.' },
    { do: 'point', find: textOf('Output tax'), caption: 'Output tax is what you charged your customers.' },
    { do: 'point', find: textOf('Recoverable input'), caption: 'Recoverable input is tax you paid vendors and can take off.' },
    { do: 'point', find: within('VAT position', textOf('Net payable')), caption: 'Net payable is what is left. This is the amount you owe.' },
    { do: 'point', find: row('INV-0002'), caption: 'Every document behind the figures is listed here, so you can check them one by one.' },
    { do: 'click', find: pageLink(ROUTES.accountingTaxVatReconciliation), caption: 'Before you file, open Reconciliation.' },
    { do: 'point', find: textOf('VAT is reconciled'), caption: 'This confirms that the return agrees with your books. If it does not, the problems are listed below.' }
  ]
};
