import { PERMISSIONS } from '../../../app/constants/permissions.js';
import { ROUTES } from '../../../app/constants/routes.js';
import { endpoints } from '../../api/endpoints.js';
import { accounts, customers, get, id, isoDay, now, post, practice, put, vendors } from '../sampleData.js';
import { button, buttonWith, field, heading, inRow, pageLink, row, sideLink, tab, textOf, within } from '../tutorialEngine.js';

const { tax } = endpoints.accounting;
const BASE = '/core/accounting/tax/ghana';
const FISCAL = '/modules/integrations/fiscalization';
const YEAR = Number(isoDay().slice(0, 4));
const monthStart = `${isoDay().slice(0, 7)}-01`;
const customer = customers[0];
const vendor = vendors[0];
const manage = [PERMISSIONS.taxRead, PERMISSIONS.taxManage];

const openTax = { do: 'click', find: sideLink(ROUTES.accountingTax), caption: 'Open Taxes from the side menu.' };
const section = (route, caption) => ({ do: 'click', find: pageLink(route), caption });
const data = (value) => ({ data: value });

const servicesRate = {
  id: id('wht-services'), code: 'GH_WHT_SERVICES', name: 'Supply of services', rate: '7.500000', reporting_group: 'SERVICES', withholding_regime: 'income_wht',
  withholding_treatment: 'creditable', threshold_basis: 'annual', threshold_amount: '2000.00', status: 'active'
};
const rates = () => get(tax.ghanaWithholdingRates, () => data([servicesRate]));

export const taxProfileTutorial = {
  id: 'tax-profile',
  title: 'Set a customer\'s or vendor\'s tax details',
  summary: 'Save a TIN and decide whether tax is withheld when you pay them.',
  page: ROUTES.accountingTaxPartnerProfiles,
  permissions: manage,
  createPractice() {
    let profiles = [];
    return practice([
      rates(),
      get(tax.partnerProfiles(), () => data(profiles)),
      get(tax.jurisdictions, () => data([{ id: id('jurisdiction'), code: 'GH', name: 'Ghana' }])),
      post(tax.partnerProfiles(), (body) => {
        profiles = [{
          id: id('profile'), partner_id: body.partnerId, legal_name: body.legalName, tax_registration_no: body.taxRegistrationNo, residency_status: body.residencyStatus,
          registration_status: body.registrationStatus, is_tax_registered: body.isTaxRegistered, is_tax_exempt: false, withholding_applicable: body.withholdingApplicable,
          default_withholding_category: body.defaultWithholdingCategory, updated_at: now()
        }];
        return data(profiles[0]);
      })
    ]);
  },
  tryIt: { label: 'Set up real tax details', to: ROUTES.accountingTaxPartnerProfiles },
  doneMessage: 'You have seen how to set tax details. The app uses them on every bill, payment and tax return for this vendor.',
  steps: [
    openTax,
    section(ROUTES.accountingTaxConfiguration, 'Choose Setup.'),
    section(ROUTES.accountingTaxPartnerProfiles, 'Choose Partner profiles.'),
    { do: 'click', find: inRow(vendor.name, button('Configure')), caption: 'Click the pencil next to the customer or vendor.' },
    { do: 'type', find: field('TIN / tax registration number'), value: 'C0012345678', caption: 'Enter their TIN. You cannot file a withholding return without it.' },
    { do: 'choose', find: field('Residency'), value: 'resident', caption: 'Say whether they are resident in Ghana.' },
    { do: 'choose', find: field('Registration status'), value: 'registered', caption: 'Say whether they are registered for VAT.' },
    { do: 'click', find: field('Tax registered'), caption: 'If they are, tick Tax registered.' },
    { do: 'click', find: field('Income WHT applicable'), caption: 'Tick this if you must withhold income tax when you pay them.' },
    { do: 'choose', find: field('Default withholding category'), value: 'SERVICES', caption: 'Choose what they usually supply. This sets the rate.' },
    { do: 'click', find: button('Save tax profile'), caption: 'Click Save tax profile.' },
    { do: 'point', find: row(vendor.name), caption: 'The vendor is ready for tax.' }
  ]
};

export const inputVatTutorial = {
  id: 'claimable-vat',
  title: 'Work out how much VAT you can claim',
  summary: 'For businesses that sell both taxable and exempt goods.',
  page: ROUTES.accountingTaxVatApportionment,
  permissions: manage,
  createPractice() {
    let record = null;
    return practice([
      get(tax.ghanaVatApportionments(), () => data(record ? [record] : [])),
      post(tax.ghanaVatApportionmentCalculate, (body) => {
        record = {
          id: id('apportionment'), period_start: body.periodStart, period_end: body.periodEnd, method: body.method, taxable_supplies: '80000.00', exempt_supplies: '20000.00',
          raw_recovery_ratio: '0.800000', allowed_recovery_ratio: '0.800000', threshold_applied: 'ratio', mixed_input_tax: '3000.00', total_recoverable_input_tax: '2400.00',
          adjustment_amount: '-600.00', status: 'calculated', journal_entry_id: null
        };
        return data(record);
      }),
      post(tax.ghanaVatApportionmentPost(id('apportionment')), () => { record = { ...record, status: 'posted', journal_entry_id: id('journal') }; return data(record); })
    ]);
  },
  tryIt: { label: 'Work out my VAT', to: ROUTES.accountingTaxVatApportionment },
  doneMessage: 'You have seen how to work out the VAT you can claim. Do this before you prepare the VAT return for the month.',
  steps: [
    openTax,
    section(ROUTES.accountingTaxVat, 'Choose VAT.'),
    section(ROUTES.accountingTaxVatApportionment, 'Choose Input tax.'),
    { do: 'click', find: button('Calculate period'), caption: 'Click Calculate period.' },
    { do: 'type', find: field('Period start'), value: monthStart, caption: 'Set the first day of the month.' },
    { do: 'type', find: field('Period end'), value: isoDay(), caption: 'Set the last day.' },
    { do: 'point', find: field('Taxable supplies override'), caption: 'Leave these two empty. The app works them out from your sales.' },
    { do: 'click', find: button('Calculate'), caption: 'Click Calculate.' },
    { do: 'point', find: row('80.00%'), caption: 'Here 80% of sales are taxable, so 80% of the VAT on shared costs can be claimed.' },
    { do: 'click', find: inRow('80.00%', button('Post')), caption: 'Click Post to record the part you cannot claim as a cost.' },
    { do: 'type', find: field('Journal memo (optional)'), value: 'VAT you cannot claim this month', caption: 'Add a note.' },
    { do: 'click', find: button('Post adjustment'), caption: 'Click Post adjustment.' },
    { do: 'point', find: row('Posted'), caption: 'It is posted, and your VAT return will use it.' }
  ]
};

export const importedServicesTutorial = {
  id: 'imported-services',
  title: 'Record VAT on services from abroad',
  summary: 'For things like foreign software and consultants, where you pay the VAT yourself.',
  page: ROUTES.accountingTaxImportedServices,
  permissions: manage,
  createPractice() {
    let record = null;
    const component = (code, name, rate, amount) => ({
      id: id(code), tax_code: code, tax_name: name, tax_rate: rate, taxable_amount: '6200.00', tax_amount: amount, recoverable_amount: amount, nonrecoverable_amount: '0.00'
    });
    const detail = () => ({ ...record, tax_details: [component('GH_VAT_15', 'VAT', '15', '930.00'), component('GH_NHIL', 'NHIL', '2.5', '155.00'), component('GH_GETFUND', 'GETFund', '2.5', '155.00')] });
    return practice([
      get(tax.ghanaImportedServices(), () => data(record ? [record] : [])),
      get(endpoints.reporting.tax.ghanaImportedServicesSummary(), () => null),
      post(tax.ghanaImportedServices(), (body) => {
        record = {
          id: id('imported-service'), supplier_id: null, supplier_name: null, document_no: body.documentNo, description: body.description, service_date: body.serviceDate,
          tax_period_start: monthStart, tax_period_end: isoDay(), declaration_due_date: isoDay(21), supplier_country_code: body.supplierCountryCode, currency_code: body.currencyCode,
          foreign_amount: body.foreignAmount, exchange_rate: body.exchangeRate, taxable_amount: body.taxableAmount, tax_code: 'GH_IMPORTED_SERVICES_20', tax_code_name: 'Imported services',
          total_tax_amount: '1240.00', recoverable_tax_amount: '1240.00', nonrecoverable_tax_amount: '0.00', recovery_basis: body.recoveryBasis, recoverable_percent: '1', status: 'draft'
        };
        return detail();
      }),
      get(tax.ghanaImportedService(id('imported-service')), () => detail()),
      post(tax.ghanaImportedServicePost(id('imported-service')), () => { record = { ...record, status: 'posted', journal_entry_id: id('journal') }; return detail(); })
    ]);
  },
  tryIt: { label: 'Record a real service', to: ROUTES.accountingTaxImportedServices },
  doneMessage: 'You have seen how to record VAT on a service from abroad. It is added to your next VAT return.',
  steps: [
    openTax,
    section(ROUTES.accountingTaxVat, 'Choose VAT.'),
    section(ROUTES.accountingTaxImportedServices, 'Choose Imported services.'),
    { do: 'click', find: button('New imported service'), caption: 'Click New imported service.' },
    { do: 'type', find: field('Supplier document number'), value: 'US-8841', caption: 'Enter the foreign supplier\'s invoice number.' },
    { do: 'type', find: field('Imported service description'), value: 'Design software, one year', caption: 'Describe the service.' },
    { do: 'type', find: field('Supplier country code'), value: 'US', caption: 'Enter the country it came from.' },
    { do: 'type', find: field('Foreign amount'), value: 400, caption: 'Enter what you paid in their currency.' },
    { do: 'type', find: field('Exchange rate'), value: 15.5, caption: 'Enter the exchange rate.' },
    { do: 'type', find: field('GHS taxable amount'), value: 6200, caption: 'Enter the amount in cedis.' },
    { do: 'choose', find: field('Input tax recovery'), value: 'direct_taxable', caption: 'Choose what you use it for. If it is for sales that carry VAT, you can claim this tax back.' },
    { do: 'click', find: button('Save draft'), caption: 'Click Save draft.' },
    { do: 'point', find: row('NHIL'), caption: 'The app works out the VAT and levies for you.' },
    { do: 'click', find: button('Post'), caption: 'Click Post to record it in your books.' },
    { do: 'point', find: button('Open journal'), caption: 'It is posted. You can open the entry here.' }
  ]
};

export const withholdingCertificateTutorial = {
  id: 'withholding-certificate',
  title: 'Record a withholding certificate',
  summary: 'When a customer keeps back tax from your payment, save their certificate so you can claim it.',
  page: ROUTES.accountingTaxWithholdingCertificates,
  permissions: manage,
  createPractice() {
    let certificates = [];
    return practice([
      rates(),
      get(tax.ghanaWithholdingCertificates(), () => data(certificates)),
      post(tax.ghanaWithholdingCertificateReceived, (body) => {
        const certificate = {
          id: id('certificate'), regime: body.regime, certificate_role: 'received', certificate_no: body.certificateNo, certificate_date: body.certificateDate, partner_name: customer.name,
          taxable_basis: body.taxableBasis, withheld_amount: body.withheldAmount, status: 'issued', source_document_no: body.sourceDocumentNo, event_date: body.eventDate
        };
        certificates = [certificate];
        return data({ event: { id: id('event') }, certificate });
      })
    ]);
  },
  tryIt: { label: 'Record a real certificate', to: ROUTES.accountingTaxWithholdingCertificates },
  doneMessage: 'You have seen how to record a certificate. It is taken off the income tax you pay at the end of the year.',
  steps: [
    openTax,
    section(ROUTES.accountingTaxWithholding, 'Choose Withholding.'),
    section(ROUTES.accountingTaxWithholdingCertificates, 'Choose Certificates.'),
    { do: 'click', find: button('Record received certificate'), caption: 'Click Record received certificate.' },
    { do: 'choose', find: field('Partner'), value: customer.id, caption: 'Choose the customer who kept back the tax.' },
    { do: 'type', find: field('Certificate number'), value: 'WHT-55120', caption: 'Enter the number on the certificate.' },
    { do: 'type', find: field('Certificate date'), value: isoDay(-2), caption: 'Enter its date.' },
    { do: 'type', find: field('Taxable basis'), value: 4000, caption: 'Enter the amount the tax was worked out on.' },
    { do: 'choose', find: field('Withholding tax code'), value: servicesRate.id, caption: 'Choose the kind of supply. The rate fills in.' },
    { do: 'type', find: field('Withheld amount'), value: 300, caption: 'Enter the tax they kept back.' },
    { do: 'click', find: button('Save certificate'), caption: 'Click Save certificate.' },
    { do: 'point', find: row('WHT-55120'), caption: 'The certificate is saved.' }
  ]
};

export const payWithholdingTutorial = {
  id: 'pay-withholding',
  title: 'Pay over withholding tax',
  summary: 'Pay GRA the tax you kept back from vendors.',
  page: ROUTES.accountingTaxWithholdingRemittances,
  permissions: manage,
  createPractice() {
    let record = null;
    const event = {
      id: id('event'), regime: 'income_wht', direction: 'payable', status: 'open', partner_name: vendor.name, event_date: isoDay(-5), source_document_no: 'BILL-0021',
      category_code: 'SERVICES', taxable_basis: '4000.00', withheld_amount: '300.00'
    };
    return practice([
      get(tax.ghanaWithholdingRemittances(), () => data(record ? [record] : [])),
      get(tax.ghanaWithholdingEvents(), () => data(record ? [] : [event])),
      post(tax.ghanaWithholdingRemittances(), (body) => {
        record = {
          id: id('remittance'), remittance_no: 'WTR-000001', withholding_regime: body.regime, status: 'draft', period_start: body.periodStart, period_end: body.periodEnd, due_date: isoDay(15),
          remittance_date: body.remittanceDate, currency_code: 'GHS', settlement_account_id: body.settlementAccountId, reference: body.reference, total_amount: '300.00', journal_entry_id: null
        };
        return data(record);
      }),
      post(tax.ghanaWithholdingRemittancePost(id('remittance')), () => { record = { ...record, status: 'posted' }; return data({ remittanceId: record.id, status: 'posted' }); })
    ]);
  },
  tryIt: { label: 'Pay real withholding tax', to: ROUTES.accountingTaxWithholdingRemittances },
  doneMessage: 'You have seen how to pay over withholding tax. Make the payment to GRA as well: the app records it but does not send the money.',
  steps: [
    openTax,
    section(ROUTES.accountingTaxWithholding, 'Choose Withholding.'),
    section(ROUTES.accountingTaxWithholdingRemittances, 'Choose Remittances.'),
    { do: 'point', find: heading('Withholding Remittances'), caption: 'Your payments to GRA are listed here.' },
    { do: 'click', find: tab('Prepare remittance'), caption: 'Click Prepare remittance.' },
    { do: 'choose', find: field('Settlement account'), value: accounts.bank.id, caption: 'Choose the bank account you are paying from.' },
    { do: 'click', find: textOf(vendor.name), caption: 'Tick each tax amount you are paying. This one was kept back from a vendor\'s bill.' },
    { do: 'type', find: field('Reference'), value: 'GRA-7781', caption: 'Enter the payment reference.' },
    { do: 'click', find: buttonWith('300.00'), caption: 'Click Prepare.' },
    { do: 'click', find: inRow('WTR-000001', button('Post')), caption: 'When you have paid GRA, click Post.' },
    { do: 'click', find: button('Post remittance'), caption: 'Confirm to record it in your books.' },
    { do: 'point', find: row('WTR-000001'), caption: 'The tax is paid and no longer owed.' }
  ]
};

export const withholdingReturnTutorial = {
  id: 'withholding-return',
  title: 'File the withholding tax return',
  summary: 'Prepare the monthly DT110 return for GRA.',
  page: ROUTES.accountingTaxWithholdingReturns,
  permissions: manage,
  createPractice() {
    let record = null;
    const path = tax.ghanaWithholdingReturn(id('return'));
    const lines = [{
      id: id('line'), event_date: isoDay(-5), source_document_no: 'BILL-0021', partner_id: vendor.id, partner_tax_identifier: 'C0012345678', category_code: 'SERVICES',
      taxable_basis: '4000.00', tax_rate: '7.5', withheld_amount: '300.00', certificate_no: 'WHT-000001'
    }];
    return practice([
      get(tax.ghanaWithholdingReturns(), () => data(record ? [record] : [])),
      post(tax.ghanaWithholdingReturns(), (body) => {
        record = {
          id: id('return'), regime: body.regime, form_code: 'DT110', version_no: 1, period_start: body.periodStart, period_end: body.periodEnd, due_date: isoDay(15),
          total_taxable_basis: '4000.00', total_withheld: '300.00', status: 'draft', gra_reference: null
        };
        return data(record);
      }),
      get(path, () => data({ ...record, lines })),
      post(tax.ghanaWithholdingReturnFinalize(id('return')), () => { record = { ...record, status: 'finalized' }; return data(record); }),
      post(tax.ghanaWithholdingReturnFiled(id('return')), (body) => { record = { ...record, status: 'filed', gra_reference: body.graReference }; return data(record); })
    ]);
  },
  tryIt: { label: 'Prepare a real return', to: ROUTES.accountingTaxWithholdingReturns },
  doneMessage: 'You have seen how to prepare a withholding return. Send it on the GRA website: the app keeps your record but does not send it.',
  steps: [
    openTax,
    section(ROUTES.accountingTaxWithholding, 'Choose Withholding.'),
    section(ROUTES.accountingTaxWithholdingReturns, 'Choose Returns.'),
    { do: 'click', find: button('Prepare return'), caption: 'Click Prepare return.' },
    { do: 'point', find: field('Return type'), caption: 'DT110 is for income tax you kept back. There is another for VAT.' },
    { do: 'type', find: field('Period start'), value: monthStart, caption: 'Set the first day of the month.' },
    { do: 'type', find: field('Period end'), value: isoDay(), caption: 'Set the last day.' },
    { do: 'click', find: button('Prepare return'), caption: 'Click Prepare return to build it.' },
    { do: 'point', find: row('BILL-0021'), caption: 'Check each line. A line without a TIN must be fixed in the vendor\'s tax details first.' },
    { do: 'click', find: button('Finalize'), needs: PERMISSIONS.taxApprove, caption: 'Click Finalize to lock the figures.' },
    { do: 'click', find: button('Mark filed'), caption: 'After you send it to GRA, click Mark filed.' },
    { do: 'type', find: field('GRA filing reference'), value: 'GRA-DT110-9', caption: 'Enter the reference GRA gave you.' },
    { do: 'click', find: button('Mark filed'), caption: 'Click Mark filed again to save it.' },
    { do: 'point', find: heading('DT110 Withholding Return'), caption: 'The return is filed.' }
  ]
};

const citRate = { id: id('cit-rate'), code: 'GH_CIT_25', name: 'Standard rate', tax_rate: '25.000000' };

export const corporateTaxTutorial = {
  id: 'corporate-tax',
  title: 'Prepare corporate income tax',
  summary: 'Turn your yearly profit into the DT101 return.',
  page: ROUTES.accountingTaxCorporate,
  permissions: [PERMISSIONS.taxGhanaCitRead, PERMISSIONS.taxGhanaCitManage],
  createPractice() {
    let record = null;
    let settings = {
      enabled: false, default_rate_version_id: null, basis_period_start_month: 1, basis_period_end_month: 12, taxpayer_id: '', gra_tax_office: '', industry_rate_reviewed: false
    };
    const path = `${BASE}/cit/computations`;
    const money = (value) => value.toFixed(2);
    const present = (adjustments = []) => {
      const added = adjustments.reduce((sum, entry) => sum + Number(entry.amount), 0);
      const chargeable = 60000 + added - 8000;
      const gross = chargeable * 0.25;
      return {
        id: id('computation'), tax_year: YEAR, version_no: 1, rate_code: citRate.code, tax_rate: citRate.tax_rate, status: 'draft', annual_return_due_date: isoDay(120), gra_reference: null,
        accounting_profit: '60000.00', add_backs: money(added), other_assessable_income: '0.00', allowable_deductions: '0.00', adjusted_profit: money(60000 + added), capital_allowance: '8000.00',
        loss_relief: '0.00', chargeable_income: money(chargeable), gross_tax: money(gross), withholding_credits: '300.00', other_tax_credits: '0.00', tax_after_credits: money(gross - 300),
        instalments_paid: '0.00', net_tax_payable: money(gross - 300), overpayment: '0.00', adjustments
      };
    };
    return practice([
      get(`${BASE}/cit/settings`, () => data(settings)),
      put(`${BASE}/cit/settings`, (body) => {
        settings = { ...settings, enabled: body.enabled, default_rate_version_id: body.defaultRateVersionId, taxpayer_id: body.taxpayerId };
        return data(settings);
      }),
      get(`${BASE}/cit/rates`, () => data([citRate])),
      get(`${BASE}/cit/self-assessments`, () => data([])),
      get(path, () => data(record ? [record] : [])),
      post(path, () => { record = present(); return data(record); }),
      get(`${path}/${id('computation')}`, () => data(record)),
      post(`${path}/${id('computation')}/adjustments`, (body) => {
        record = present([{ id: id('adjustment'), adjustment_type: body.adjustmentType, code: body.code, description: body.description, amount: body.amount, legal_reference: body.legalReference }]);
        return data(record);
      }),
      post(`${path}/${id('computation')}/finalize`, () => { record = { ...record, status: 'finalized' }; return data(record); })
    ]);
  },
  tryIt: { label: 'Prepare my income tax', to: ROUTES.accountingTaxCorporate },
  doneMessage: 'You have seen how to prepare corporate income tax. Ask your accountant to check it before you send it to GRA.',
  steps: [
    openTax,
    section(ROUTES.accountingTaxCorporate, 'Choose Corporate tax.'),
    { do: 'click', find: field('Enable Ghana CIT'), caption: 'The first time, turn it on.' },
    { do: 'type', find: field('Taxpayer ID / TIN'), value: 'C0098765432', caption: 'Enter your company\'s TIN.' },
    { do: 'choose', find: field('Default CIT rate'), value: citRate.id, caption: 'Choose your tax rate. Most companies pay 25%.' },
    { do: 'click', find: button('Save CIT settings'), caption: 'Click Save CIT settings.' },
    { do: 'click', find: button('Prepare DT101'), caption: 'Click Prepare DT101. Your profit, capital allowances and tax already paid are filled in.' },
    { do: 'click', find: within('CIT computations', button('Open')), caption: 'Open the computation.' },
    { do: 'type', find: field('Code'), value: 'DONATIONS', caption: 'Some costs are not allowed for tax. Add each one back here.' },
    { do: 'type', find: field('Amount'), value: 1500, caption: 'Enter the amount of the cost.' },
    { do: 'type', find: field('Description'), value: 'Donations without approval', caption: 'Say what it is.' },
    { do: 'click', find: button('Add and recalculate'), caption: 'Click Add and recalculate.' },
    { do: 'point', find: textOf('Net CIT payable'), caption: 'This is the tax you have to pay.' },
    { do: 'click', find: button('Finalize DT101'), needs: PERMISSIONS.taxGhanaCitFile, caption: 'When everything is right, click Finalize DT101.' },
    { do: 'point', find: button('Mark filed'), caption: 'After you send it to GRA, enter their reference and click Mark filed.' }
  ]
};

export const capitalAllowancesTutorial = {
  id: 'capital-allowances',
  title: 'Record capital allowances',
  summary: 'Claim tax relief for equipment, vehicles and buildings.',
  page: ROUTES.accountingTaxCapitalAllowances,
  permissions: [PERMISSIONS.taxGhanaCitRead, PERMISSIONS.taxGhanaCitManage],
  createPractice() {
    let assets = [];
    let run = null;
    const path = `${BASE}/capital-allowances`;
    const taxClass = { id: id('tax-class'), code: 'GH_CA_CLASS_1', name: 'Class 1', method: 'reducing_balance', rate: '40.000000', useful_life_required: false };
    return practice([
      get(`${path}/classes`, () => data([taxClass])),
      get(`${path}/assets`, () => data(assets)),
      post(`${path}/assets`, (body) => {
        assets = [{
          id: id('tax-asset'), tax_asset_code: body.taxAssetCode, description: body.description, class_code: taxClass.code, class_name: taxClass.name, tax_cost: body.taxCost,
          first_use_date: body.firstUseDate, status: 'active'
        }];
        return data(assets[0]);
      }),
      get(`${path}/runs`, () => data(run ? [run] : [])),
      post(`${path}/runs`, () => {
        const allowance = Number(assets[0]?.tax_cost ?? 0) * 0.4;
        const closing = Number(assets[0]?.tax_cost ?? 0) - allowance;
        run = {
          id: id('ca-run'), tax_year: YEAR, version_no: 1, status: 'draft', total_opening_wdv: '0.00', total_additions: assets[0]?.tax_cost, total_capital_allowance: allowance.toFixed(2),
          total_closing_wdv: closing.toFixed(2),
          lines: [{ id: id('ca-line'), asset_code: assets[0]?.tax_asset_code, description: assets[0]?.description, class_code: taxClass.code, capital_allowance: allowance.toFixed(2), closing_wdv: closing.toFixed(2) }]
        };
        return data(run);
      }),
      get(`${path}/runs/${id('ca-run')}`, () => data(run)),
      post(`${path}/runs/${id('ca-run')}/finalize`, () => { run = { ...run, status: 'finalized' }; return data(run); })
    ]);
  },
  tryIt: { label: 'Record real allowances', to: ROUTES.accountingTaxCapitalAllowances },
  doneMessage: 'You have seen how to record capital allowances. The amount is taken off your profit when you prepare corporate income tax.',
  steps: [
    openTax,
    section(ROUTES.accountingTaxCorporate, 'Choose Corporate tax.'),
    section(ROUTES.accountingTaxCapitalAllowances, 'Choose Capital allowances.'),
    { do: 'choose', find: field('Ghana tax class'), value: id('tax-class'), caption: 'Choose the class. Computers are Class 1, vehicles are Class 2.' },
    { do: 'type', find: field('Tax asset code'), value: 'TA-001', caption: 'Give the item a code.' },
    { do: 'type', find: field('First use date'), value: isoDay(-90), caption: 'Enter when you started using it.' },
    { do: 'type', find: field('Description'), value: 'Office computers', caption: 'Describe it.' },
    { do: 'type', find: field('Tax cost'), value: 20000, caption: 'Enter what it cost.' },
    { do: 'click', find: button('Add tax asset'), caption: 'Click Add tax asset.' },
    { do: 'click', find: button(`Prepare ${YEAR}`), caption: 'At the end of the year, click Prepare.' },
    { do: 'point', find: textOf(`${YEAR} capital allowance`), caption: 'This is the amount you can take off your profit for tax.' },
    { do: 'click', find: button('Finalize'), needs: PERMISSIONS.taxGhanaCitFile, caption: 'Click Finalize to use it in your tax return.' }
  ]
};

export const setUpEvatTutorial = {
  id: 'set-up-evat',
  title: 'Set up E-VAT',
  summary: 'Get the app ready to send your invoices to GRA.',
  page: ROUTES.accountingTaxEvat,
  permissions: [PERMISSIONS.taxRead, PERMISSIONS.fiscalizationRead, PERMISSIONS.fiscalizationManage],
  createPractice() {
    let settings = {
      enabled: false, adapter_code: 'GRA_EVAT_SIM', adapter_mode: 'simulation', onboarding_status: 'not_requested', auto_prepare_invoices: true, auto_prepare_pos: true, auto_queue: false,
      offline_window_hours: 24, require_customer_tax_id_for_input_credit: true, has_api_key: false, has_api_secret: false
    };
    let locations = [];
    let devices = [];
    return practice([
      get(`${FISCAL}/readiness`, () => ({
        score: 40, settings, stats: { devices: { total: 0, certified: 0 }, queue: { pending: 0, dead_letter: 0 } }, checks: { enabled: false, seller_tax_number: true, fiscal_location: false, fiscal_device: false }
      })),
      get(`${FISCAL}/settings`, () => settings),
      put(`${FISCAL}/settings`, (body) => { settings = { ...settings, enabled: body.enabled, onboarding_status: body.onboardingStatus, auto_queue: body.autoQueue }; return settings; }),
      get(`${FISCAL}/locations`, () => locations),
      post(`${FISCAL}/locations`, (body) => { locations = [{ id: id('fiscal-location'), code: body.code, name: body.name, gra_branch_reference: body.graBranchReference, status: 'active' }]; return locations[0]; }),
      get(`${FISCAL}/devices`, () => devices),
      post(`${FISCAL}/devices`, (body) => {
        devices = [{ id: id('fiscal-device'), device_code: body.deviceCode, device_name: body.deviceName, location_name: locations[0]?.name, status: body.status }];
        return devices[0];
      })
    ]);
  },
  tryIt: { label: 'Set up my E-VAT', to: ROUTES.accountingTaxEvatSettings },
  doneMessage: 'You have seen how to set up E-VAT. It stays in simulation, which means nothing counts as certified by GRA, until GRA approves your connection.',
  steps: [
    openTax,
    section(ROUTES.accountingTaxEvat, 'Choose E-VAT.'),
    { do: 'point', find: textOf('Readiness checks'), caption: 'This page shows what is still missing.' },
    section(ROUTES.accountingTaxEvatSettings, 'Choose Settings.'),
    { do: 'click', find: field('Enable E-VAT fiscalization'), caption: 'Turn on E-VAT.' },
    { do: 'choose', find: field('GRA onboarding status'), value: 'requested', caption: 'Say how far you are with your GRA application.' },
    { do: 'click', find: field('Auto-queue fiscal documents'), caption: 'Tick this to line up each invoice for sending as soon as it is issued.' },
    { do: 'click', find: button('Save E-VAT settings'), caption: 'Click Save E-VAT settings.' },
    section(ROUTES.accountingTaxEvatDevices, 'Choose Locations & devices.'),
    { do: 'type', find: field('Location code'), value: 'HQ', caption: 'Add the place you sell from. Give it a code.' },
    { do: 'type', find: field('Location name'), value: 'Head office', caption: 'Give it a name.' },
    { do: 'click', find: button('Save location'), caption: 'Click Save location.' },
    { do: 'choose', find: field('Fiscal location'), value: id('fiscal-location'), caption: 'Then add the device that issues invoices there.' },
    { do: 'type', find: field('Device code'), value: 'DEV-01', caption: 'Enter a code for the device.' },
    { do: 'click', find: button('Save device'), caption: 'Click Save device.' },
    { do: 'point', find: textOf('DEV-01'), caption: 'The location and device are ready.' }
  ]
};

export const sendEvatTutorial = {
  id: 'send-evat',
  title: 'Send invoices through E-VAT',
  summary: 'Send an issued invoice to GRA and check that it was accepted.',
  page: ROUTES.accountingTaxEvatDocuments,
  permissions: [PERMISSIONS.taxRead, PERMISSIONS.fiscalizationRead, PERMISSIONS.fiscalizationOperate],
  createPractice() {
    let status = 'ready';
    const present = () => ({
      id: id('fiscal-document'), source_type: 'invoice', source_number: 'INV-0012', document_type: 'invoice', supply_at: now(), currency_code: 'GHS', totals_json: { payableAmount: '1150.00' },
      status, payload_hash: '9f2c61', is_simulation: true, gra_reference: status === 'simulated' ? 'SIM-000012' : null, serial_number: status === 'simulated' ? 'SIM-1' : null,
      lines_json: [{ description: 'Consulting', quantity: '1', unitPrice: '1000.00', taxExclusiveAmount: '1000.00', taxAmount: '150.00' }]
    });
    const queued = () => ({
      id: id('queue'), fiscal_document_id: id('fiscal-document'), source_number: 'INV-0012', adapter_code: 'GRA_EVAT_SIM', attempt_count: status === 'simulated' ? 1 : 0, max_attempts: 8,
      next_attempt_at: now(), status, last_error: null
    });
    return practice([
      get(`${FISCAL}/readiness`, () => null),
      get(`${FISCAL}/documents`, () => [present()]),
      get(`${FISCAL}/documents/${id('fiscal-document')}`, () => present()),
      post(`${FISCAL}/documents/${id('fiscal-document')}/queue`, () => { status = 'queued'; return queued(); }),
      get(`${FISCAL}/queue`, () => status === 'ready' ? [] : [queued()]),
      post(`${FISCAL}/queue/process`, () => { status = 'simulated'; return ({ claimed: 1, results: [{ queueId: id('queue'), status: 'simulated' }] }); })
    ]);
  },
  tryIt: { label: 'Open my E-VAT documents', to: ROUTES.accountingTaxEvatDocuments },
  doneMessage: 'You have seen how to send an invoice. In simulation it is marked as simulated. After GRA approves your connection it will be marked as certified.',
  steps: [
    openTax,
    section(ROUTES.accountingTaxEvat, 'Choose E-VAT.'),
    section(ROUTES.accountingTaxEvatDocuments, 'Choose Fiscal documents.'),
    { do: 'point', find: row('INV-0012'), caption: 'Every invoice you issue gets a copy here for GRA.' },
    { do: 'click', find: inRow('INV-0012', button('Open')), caption: 'Open one that is ready.' },
    { do: 'click', find: button('Queue'), caption: 'Click Queue to line it up for sending.' },
    section(ROUTES.accountingTaxEvatQueue, 'Choose Transmission queue.'),
    { do: 'click', find: button('Process queue'), needs: PERMISSIONS.fiscalizationRetry, caption: 'Click Process queue to send everything that is waiting.' },
    { do: 'point', find: row('INV-0012'), caption: 'The status shows whether it went through. If it did not, the reason is under Last error.' }
  ]
};
