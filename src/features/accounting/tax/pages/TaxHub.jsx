import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Landmark,
  Percent,
  RefreshCw,
  ReceiptText,
  ShieldCheck,
} from 'lucide-react';

import { ROUTES } from '../../../../app/constants/routes.js';
import { useApi } from '../../../../shared/hooks/useApi.js';
import { ContentCard } from '../../../../shared/components/layout/ContentCard.jsx';
import { Badge } from '../../../../shared/components/ui/Badge.jsx';
import { Button } from '../../../../shared/components/ui/Button.jsx';
import { makeTaxApi } from '../api/tax.api.js';
import { DashboardPlacementSlot } from '../../../../shared/dashboard/DashboardPlacementSlot.jsx';
import { FitText } from '../../../../shared/components/ui/FitText.jsx';

function money(value) {
  const n = Number(value || 0);
  return new Intl.NumberFormat('en-GH', {
    style: 'currency',
    currency: 'GHS',
    maximumFractionDigits: 2,
  }).format(Number.isFinite(n) ? n : 0);
}

function titleCase(value) {
  return String(value || 'not available').replaceAll('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function readinessTone(status) {
  if (status === 'ready') return 'success';
  if (status === 'ready_with_warnings' || status === 'in_progress') return 'warning';
  return 'danger';
}

const ACTION_ROUTES = {
  taxpayer_id: ROUTES.accountingTaxCorporate,
  cit_enabled: ROUTES.accountingTaxCorporate,
  cit_rate: ROUTES.accountingTaxCorporate,
  cit_accounts: ROUTES.accountingTaxCorporate,
  vat_registration: ROUTES.accountingTaxVat,
  catalog_classification: ROUTES.accountingTaxCatalogProfiles,
  withholding_review: ROUTES.accountingTaxWithholding,
  evat: ROUTES.accountingTaxEvat,
  tax_assets: ROUTES.accountingTaxCapitalAllowances,
  industry_profile: ROUTES.accountingTaxIndustryProfile,
  fiscal_dead_letters: ROUTES.accountingTaxEvatQueue,
};

function MetricCard({ label, value, helper, icon: Icon, tone = 'muted' }) {
  return (
    <ContentCard>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</div>
          <FitText className="mt-2 text-2xl font-bold tracking-tight text-slate-950" size="2xl">{value}</FitText>
          {helper ? <div className="mt-1 text-xs leading-5 text-slate-500">{helper}</div> : null}
        </div>
        <div className="rounded-xl bg-slate-50 p-2.5 text-slate-600 ring-1 ring-slate-100">
          <Icon className="h-5 w-5" />
        </div>
      </div>
      {tone !== 'muted' ? <div className="mt-3"><Badge tone={tone}>{tone === 'success' ? 'Ready' : tone === 'danger' ? 'Attention' : 'Review'}</Badge></div> : null}
    </ContentCard>
  );
}

export default function TaxHub() {
  const [searchParams] = useSearchParams();
  const { http } = useApi();
  const api = useMemo(() => makeTaxApi(http), [http]);
  const workspaceQ = useQuery({
    queryKey: ['tax', 'workspace'],
    queryFn: api.getWorkspace,
    staleTime: 30_000,
  });

  // Backward compatibility for the former query-string report view.
  if (searchParams.get('view') === 'reports') {
    return <Navigate to={ROUTES.accountingTaxReports} replace />;
  }

  if (workspaceQ.isLoading) {
    return <ContentCard><div className="py-12 text-center text-sm text-slate-500">Loading tax workspace…</div></ContentCard>;
  }

  if (workspaceQ.isError) {
    return (
      <ContentCard title="Tax workspace unavailable">
        <div className="flex flex-col items-start gap-4 py-4">
          <p className="text-sm text-slate-600">The tax dashboard could not be loaded. No tax records were changed.</p>
          <Button variant="outline" leftIcon={RefreshCw} onClick={() => workspaceQ.refetch()}>Retry</Button>
        </div>
      </ContentCard>
    );
  }

  const data = workspaceQ.data || {};
  const readiness = data.readiness || {};
  const vat = data.vat || {};
  const withholding = data.withholding || {};
  const corporateTax = data.corporateTax || {};
  const eVat = data.eVat || {};
  const issues = [
    ...(readiness.blockers || []).map((item) => ({ ...item, severity: 'blocker' })),
    ...(readiness.warnings || []).map((item) => ({ ...item, severity: 'warning' })),
  ];
  const checksByCode = new Map((readiness.checks || []).map((check) => [check.code, check]));
  const withholdingOutstanding = Number(withholding.payableOpen || 0) + Number(withholding.receivableOpen || 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-sm font-semibold text-brand-deep">Control centre</div>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">Tax position at a glance</h2>
          <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-500">
            Current statutory readiness and operational exceptions. Use the workspace navigation for the underlying workflows; this page only surfaces what needs attention.
          </p>
        </div>
        <Button variant="outline" leftIcon={RefreshCw} onClick={() => workspaceQ.refetch()} disabled={workspaceQ.isFetching}>
          Refresh status
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <MetricCard
          label="Compliance readiness"
          value={`${Number(readiness.score || 0)}%`}
          helper={titleCase(readiness.status)}
          icon={ShieldCheck}
          tone={readinessTone(readiness.status)}
        />
        <MetricCard
          label="VAT registration"
          value={vat.registered ? 'Registered' : 'Review'}
          helper={vat.registrationNumber ? `TIN / VAT: ${vat.registrationNumber}` : 'No active VAT registration found'}
          icon={Percent}
          tone={vat.registered ? 'success' : 'warning'}
        />
        <MetricCard
          label="Open withholding"
          value={money(withholdingOutstanding)}
          helper={`${Number(withholding.openEvents || 0)} open event${Number(withholding.openEvents || 0) === 1 ? '' : 's'}`}
          icon={Landmark}
          tone={withholdingOutstanding > 0 ? 'warning' : 'success'}
        />
        <MetricCard
          label="Corporate tax"
          value={corporateTax.latestStatus ? titleCase(corporateTax.latestStatus) : corporateTax.enabled ? 'Enabled' : 'Review'}
          helper={corporateTax.latestTaxYear ? `Latest computation: ${corporateTax.latestTaxYear}` : 'No CIT computation on record'}
          icon={Building2}
          tone={corporateTax.taxpayerIdConfigured ? 'success' : 'warning'}
        />
        <MetricCard
          label="E-VAT transmission"
          value={Number(eVat.deadLetters || 0) > 0 ? `${eVat.deadLetters} failed` : `${Number(eVat.pending || 0)} pending`}
          helper={eVat.enabled ? `${titleCase(eVat.adapterMode)} · ${titleCase(eVat.onboardingStatus)}` : 'Fiscalization disabled'}
          icon={ReceiptText}
          tone={Number(eVat.deadLetters || 0) > 0 ? 'danger' : eVat.enabled ? 'success' : 'muted'}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.45fr,0.75fr]">
        <ContentCard title="Attention required" actions={<Badge tone={issues.length ? 'warning' : 'success'}>{issues.length} item{issues.length === 1 ? '' : 's'}</Badge>}>
          {issues.length ? (
            <div className="divide-y divide-slate-100">
              {issues.slice(0, 8).map((item) => {
                const check = checksByCode.get(item.code);
                const route = ACTION_ROUTES[item.code];
                const blocking = item.severity === 'blocker';
                return (
                  <div key={`${item.severity}-${item.code}`} className="flex gap-3 py-4 first:pt-0 last:pb-0">
                    <div className={blocking ? 'text-red-600' : 'text-amber-600'}>
                      {blocking ? <AlertTriangle className="mt-0.5 h-5 w-5" /> : <AlertTriangle className="mt-0.5 h-5 w-5" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-sm font-semibold text-slate-900">{check?.label || titleCase(item.code)}</div>
                        <Badge tone={blocking ? 'danger' : 'warning'}>{blocking ? 'Blocker' : 'Review'}</Badge>
                      </div>
                      {item.detail ? <p className="mt-1 text-sm leading-5 text-slate-500">{item.detail}</p> : null}
                      {route ? <Link to={route} className="mt-2 inline-flex text-sm font-semibold text-brand-deep hover:underline">Resolve</Link> : null}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center gap-3 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">
              <CheckCircle2 className="h-5 w-5" />
              No tax readiness exceptions currently require attention.
            </div>
          )}
        </ContentCard>

        <div className="space-y-6">
          <ContentCard title="Upcoming control points">
            <div className="space-y-4 text-sm">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">Withholding return</div>
                <div className="mt-1 font-semibold text-slate-900">{withholding.nextReturnDueDate ? String(withholding.nextReturnDueDate).slice(0, 10) : 'No open due date'}</div>
              </div>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">Corporate tax filing</div>
                <div className="mt-1 font-semibold text-slate-900">{corporateTax.latestDueDate ? String(corporateTax.latestDueDate).slice(0, 10) : 'No prepared filing due date'}</div>
              </div>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">E-VAT exceptions</div>
                <div className="mt-1 font-semibold text-slate-900">{Number(eVat.deadLetters || 0) ? `${eVat.deadLetters} dead-letter transmission${eVat.deadLetters === 1 ? '' : 's'}` : 'No dead-letter transmissions'}</div>
              </div>
            </div>
          </ContentCard>

          <ContentCard title="Jurisdiction">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 font-bold text-slate-700">GH</div>
              <div>
                <div className="font-semibold text-slate-950">Ghana</div>
                <div className="text-sm text-slate-500">Ghana Revenue Authority (GRA)</div>
              </div>
            </div>
          </ContentCard>
        </div>
      </div>
      <DashboardPlacementSlot locationKey="tax" />
    </div>
  );
}
