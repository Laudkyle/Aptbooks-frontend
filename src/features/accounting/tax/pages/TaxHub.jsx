import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { Link } from 'react-router-dom';
import TaxReports from './TaxReports.jsx';
import { BarChart3, Building2, FileCog, Landmark, Percent, ReceiptText, ShieldCheck } from 'lucide-react';
import { PageHeader } from '../../../../shared/components/layout/PageHeader.jsx';
import { ContentCard } from '../../../../shared/components/layout/ContentCard.jsx';
import { Badge } from '../../../../shared/components/ui/Badge.jsx';
import { Button } from '../../../../shared/components/ui/Button.jsx';
import { ROUTES } from '../../../../app/constants/routes.js';

const sections = [
  { title: 'Tax reports & reconciliation', description: 'One reporting workspace for tax balances, transactions, returns, reconciliation, recoverability and compliance analytics.', to: `${ROUTES.accountingTax}?view=reports`, icon: BarChart3, badge: 'Reports' },
  { title: 'Tax configuration', description: 'Tax treatments, codes, jurisdictions, rules, accounts, defaults and filing configuration.', to: ROUTES.accountingTaxConfiguration, icon: FileCog, badge: 'Admin' },
  { title: 'VAT & returns', description: 'Ghana VAT return preparation, input-tax apportionment, imported services and reconciliation.', to: ROUTES.accountingTaxGhanaVat, icon: Percent, badge: 'Ghana' },
  { title: 'Withholding', description: 'Vendor withholding, customer withholding, certificates, remittances, returns and reconciliation.', to: ROUTES.accountingTaxWithholding, icon: Landmark, badge: 'Ghana' },
  { title: 'GRA / E-VAT', description: 'Fiscal documents, transmission queue, locations, devices, logs and E-VAT settings.', to: ROUTES.accountingTaxGhanaEvat, icon: ReceiptText, badge: 'Ghana' },
  { title: 'Ghana compliance', description: 'Single readiness view for taxpayer setup, industry profile, CIT, capital allowances and compliance blockers.', to: ROUTES.accountingTaxGhana, icon: ShieldCheck, badge: 'Ghana' },
  { title: 'Partner tax profiles', description: 'Customer and vendor tax registration, treatment, recovery and withholding defaults.', to: ROUTES.accountingTaxGhanaPartnerProfiles, icon: Building2, badge: 'Master data' },
];

function SectionCard({ section }) {
  const Icon = section.icon;
  return (
    <ContentCard className="h-full">
      <div className="flex h-full flex-col">
        <div className="flex items-start justify-between gap-4">
          <div className="rounded-xl bg-brand-primary/10 p-2 text-brand-deep"><Icon className="h-5 w-5" /></div>
          <Badge tone="muted">{section.badge}</Badge>
        </div>
        <h2 className="mt-4 text-base font-semibold text-slate-950">{section.title}</h2>
        <p className="mt-2 flex-1 text-sm leading-6 text-slate-500">{section.description}</p>
        <Link className="mt-5" to={section.to}><Button variant="outline" className="w-full">Open</Button></Link>
      </div>
    </ContentCard>
  );
}

export default function TaxHub() {
  const [searchParams, setSearchParams] = useSearchParams();
  const view = searchParams.get('view') || 'home';

  if (view === 'reports') {
    return (
      <div className="space-y-4 pb-8">
        <div className="flex items-center justify-between">
          <Button variant="outline" onClick={() => setSearchParams({})}>← Taxes</Button>
          <Badge tone="muted">Single tax reporting workspace</Badge>
        </div>
        <TaxReports embedded />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title="Taxes"
        subtitle="One tax workspace for transaction tax, VAT, withholding, Ghana compliance, E-VAT, reporting and tax configuration. IAS 12 remains in the IFRS Compliance workspace."
        icon={ReceiptText}
      />

      <ContentCard title="How AptBooks organizes tax">
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="rounded-2xl border border-border-subtle bg-slate-50/60 p-4"><div className="text-sm font-semibold text-slate-900">Transaction tax</div><p className="mt-1 text-sm text-slate-500">Tax treatments and rates determine what is calculated and reported on invoices, bills and other operational documents.</p></div>
          <div className="rounded-2xl border border-border-subtle bg-slate-50/60 p-4"><div className="text-sm font-semibold text-slate-900">Compliance</div><p className="mt-1 text-sm text-slate-500">GRA returns, withholding, E-VAT and filing workflows retain their statutory detail while sharing one tax workspace.</p></div>
          <div className="rounded-2xl border border-border-subtle bg-slate-50/60 p-4"><div className="text-sm font-semibold text-slate-900">Tax accounting</div><p className="mt-1 text-sm text-slate-500">IAS 12 remains distinct because current/deferred income-tax accounting is an IFRS accounting function, not transaction VAT.</p></div>
        </div>
      </ContentCard>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {sections.map((section) => <SectionCard key={section.title} section={section} />)}
      </div>

      <ContentCard title="Design principle">
        <p className="text-sm leading-6 text-slate-600">AptBooks keeps statutory tax components separate in the accounting engine, but the frontend presents them by user task: configure tax, process transactions, file/reconcile, manage Ghana compliance, and perform tax accounting. This avoids duplicate configuration and reporting entry points without weakening the underlying tax model.</p>
      </ContentCard>
    </div>
  );
}
