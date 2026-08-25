import {
  BarChart3,
  Building2,
  FileCog,
  Landmark,
  LayoutDashboard,
  Percent,
  ReceiptText,
  ShieldCheck,
} from 'lucide-react';

import { ROUTES } from '../../../app/constants/routes.js';
import { PERMISSIONS } from '../../../app/constants/permissions.js';

// Single source of truth for the tax workspace information architecture.
// Pages must not define their own competing global tax navigation.
export const TAX_PRIMARY_NAV = [
  {
    key: 'overview',
    label: 'Overview',
    description: 'Readiness, obligations and priority actions',
    to: ROUTES.accountingTax,
    icon: LayoutDashboard,
    end: true,
    any: [PERMISSIONS.taxRead, PERMISSIONS.taxGhanaReadinessRead],
  },
  {
    key: 'vat',
    label: 'VAT',
    description: 'Returns, input tax and imported services',
    to: ROUTES.accountingTaxVat,
    icon: Percent,
    any: [PERMISSIONS.taxRead],
  },
  {
    key: 'withholding',
    label: 'Withholding',
    description: 'WHT and WHVAT lifecycle',
    to: ROUTES.accountingTaxWithholding,
    icon: Landmark,
    any: [PERMISSIONS.taxRead],
  },
  {
    key: 'corporate',
    label: 'Corporate tax',
    description: 'CIT, self-assessment and capital allowances',
    to: ROUTES.accountingTaxCorporate,
    icon: Building2,
    any: [PERMISSIONS.taxGhanaCitRead],
  },
  {
    key: 'evat',
    label: 'E-VAT',
    description: 'Fiscal documents and GRA transmission',
    to: ROUTES.accountingTaxEvat,
    icon: ReceiptText,
    any: [PERMISSIONS.fiscalizationRead],
  },
  {
    key: 'reports',
    label: 'Reports',
    description: 'Tax balances and reconciliation',
    to: ROUTES.accountingTaxReports,
    icon: BarChart3,
    any: [PERMISSIONS.taxRead, PERMISSIONS.reportingTaxRead],
  },
  {
    key: 'setup',
    label: 'Setup',
    description: 'Codes, rules, registrations and profiles',
    to: ROUTES.accountingTaxConfiguration,
    icon: FileCog,
    any: [PERMISSIONS.taxRead],
  },
];

export const TAX_SECONDARY_NAV = {
  vat: [
    { label: 'Overview', to: ROUTES.accountingTaxVat, end: true },
    { label: 'VAT return', to: ROUTES.accountingTaxVatReturn },
    { label: 'Input tax', to: ROUTES.accountingTaxVatApportionment },
    { label: 'Imported services', to: ROUTES.accountingTaxImportedServices },
    { label: 'Reconciliation', to: ROUTES.accountingTaxVatReconciliation },
  ],
  withholding: [
    { label: 'Overview', to: ROUTES.accountingTaxWithholding, end: true },
    { label: 'Events', to: ROUTES.accountingTaxWithholdingEvents },
    { label: 'Certificates', to: ROUTES.accountingTaxWithholdingCertificates },
    { label: 'Remittances', to: ROUTES.accountingTaxWithholdingRemittances },
    { label: 'Returns', to: ROUTES.accountingTaxWithholdingReturns },
    { label: 'Reconciliation', to: ROUTES.accountingTaxWithholdingReconciliation },
  ],
  corporate: [
    { label: 'Corporate tax', to: ROUTES.accountingTaxCorporate, end: true },
    { label: 'Capital allowances', to: ROUTES.accountingTaxCapitalAllowances },
    { label: 'Industry profile', to: ROUTES.accountingTaxIndustryProfile, any: [PERMISSIONS.taxRead] },
  ],
  evat: [
    { label: 'Readiness', to: ROUTES.accountingTaxEvat, end: true },
    { label: 'Fiscal documents', to: ROUTES.accountingTaxEvatDocuments },
    { label: 'Transmission queue', to: ROUTES.accountingTaxEvatQueue },
    { label: 'Locations & devices', to: ROUTES.accountingTaxEvatDevices },
    { label: 'Activity', to: ROUTES.accountingTaxEvatLogs },
    { label: 'Settings', to: ROUTES.accountingTaxEvatSettings, any: [PERMISSIONS.fiscalizationManage] },
  ],
  setup: [
    { label: 'Tax engine', to: ROUTES.accountingTaxConfiguration, end: true },
    { label: 'Catalog profiles', to: ROUTES.accountingTaxCatalogProfiles },
    { label: 'Partner profiles', to: ROUTES.accountingTaxPartnerProfiles },
  ],
};

export const TAX_SECTION_META = {
  overview: { label: 'Tax overview', icon: ShieldCheck },
  vat: { label: 'VAT', icon: Percent },
  withholding: { label: 'Withholding', icon: Landmark },
  corporate: { label: 'Corporate tax', icon: Building2 },
  evat: { label: 'E-VAT fiscalization', icon: ReceiptText },
  reports: { label: 'Tax reports', icon: BarChart3 },
  setup: { label: 'Tax setup', icon: FileCog },
};

export function taxSectionForPath(pathname = '') {
  if (pathname.startsWith('/accounting/tax/vat')) return 'vat';
  if (pathname.startsWith('/accounting/tax/withholding')) return 'withholding';
  if (pathname.startsWith('/accounting/tax/corporate-tax')) return 'corporate';
  if (pathname.startsWith('/accounting/tax/e-vat')) return 'evat';
  if (pathname.startsWith('/accounting/tax/reports')) return 'reports';
  if (pathname.startsWith('/accounting/tax/setup')) return 'setup';
  return 'overview';
}
