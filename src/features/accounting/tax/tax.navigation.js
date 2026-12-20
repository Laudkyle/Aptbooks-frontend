import {
  BarChart3,
  Building2,
  Calculator,
  Cog,
  Factory,
  FileCheck,
  FileCog,
  FileText,
  Globe,
  History,
  Landmark,
  LayoutDashboard,
  ListOrdered,
  MonitorSmartphone,
  Percent,
  PieChart,
  ReceiptText,
  Scale,
  ScrollText,
  Send,
  Settings,
  ShieldCheck,
  Tags,
  Users,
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
    { label: 'Overview', to: ROUTES.accountingTaxVat, end: true, icon: LayoutDashboard },
    { label: 'VAT return', to: ROUTES.accountingTaxVatReturn, icon: FileText },
    { label: 'Input tax', to: ROUTES.accountingTaxVatApportionment, icon: PieChart },
    { label: 'Imported services', to: ROUTES.accountingTaxImportedServices, icon: Globe },
    { label: 'Reconciliation', to: ROUTES.accountingTaxVatReconciliation, icon: Scale },
  ],
  withholding: [
    { label: 'Overview', to: ROUTES.accountingTaxWithholding, end: true, icon: LayoutDashboard },
    { label: 'Events', to: ROUTES.accountingTaxWithholdingEvents, icon: History },
    { label: 'Certificates', to: ROUTES.accountingTaxWithholdingCertificates, icon: FileCheck },
    { label: 'Remittances', to: ROUTES.accountingTaxWithholdingRemittances, icon: Send },
    { label: 'Returns', to: ROUTES.accountingTaxWithholdingReturns, icon: FileText },
    { label: 'Reconciliation', to: ROUTES.accountingTaxWithholdingReconciliation, icon: Scale },
  ],
  corporate: [
    { label: 'Corporate tax', to: ROUTES.accountingTaxCorporate, end: true, icon: Landmark },
    { label: 'Capital allowances', to: ROUTES.accountingTaxCapitalAllowances, icon: Calculator },
    { label: 'Industry profile', to: ROUTES.accountingTaxIndustryProfile, icon: Factory, any: [PERMISSIONS.taxRead] },
  ],
  evat: [
    { label: 'Readiness', to: ROUTES.accountingTaxEvat, end: true, icon: ShieldCheck },
    { label: 'Fiscal documents', to: ROUTES.accountingTaxEvatDocuments, icon: FileText },
    { label: 'Transmission queue', to: ROUTES.accountingTaxEvatQueue, icon: ListOrdered },
    { label: 'Locations & devices', to: ROUTES.accountingTaxEvatDevices, icon: MonitorSmartphone },
    { label: 'Activity', to: ROUTES.accountingTaxEvatLogs, icon: ScrollText },
    { label: 'Settings', to: ROUTES.accountingTaxEvatSettings, icon: Settings, any: [PERMISSIONS.fiscalizationManage] },
  ],
  setup: [
    { label: 'Tax engine', to: ROUTES.accountingTaxConfiguration, end: true, icon: Cog },
    { label: 'Catalog profiles', to: ROUTES.accountingTaxCatalogProfiles, icon: Tags },
    { label: 'Partner profiles', to: ROUTES.accountingTaxPartnerProfiles, icon: Users },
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
