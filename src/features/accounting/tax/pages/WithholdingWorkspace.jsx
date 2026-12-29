import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  BadgeDollarSign,
  FileCheck2,
  Landmark,
  ReceiptText,
  RefreshCw, Plus, ArrowUpRight,
} from 'lucide-react';

import { ROUTES } from '../../../../app/constants/routes.js';
import { useApi } from '../../../../shared/hooks/useApi.js';
import { qk } from '../../../../shared/query/keys.js';
import { ContentCard } from '../../../../shared/components/layout/ContentCard.jsx';
import { Button } from '../../../../shared/components/ui/Button.jsx';
import { Input } from '../../../../shared/components/ui/Input.jsx';
import { Select } from '../../../../shared/components/ui/Select.jsx';
import { Badge } from '../../../../shared/components/ui/Badge.jsx';
import { DataTable } from '../../../../shared/components/data/DataTable.jsx';
import { makeGhanaComplianceApi } from '../api/ghanaCompliance.api.js';

import { FitText } from '../../../../shared/components/ui/FitText.jsx';
import { formatMoney } from '../../../../shared/utils/formatMoney.js';
import { cellText } from '../../../../shared/utils/formatDate.js';
import { usePagedList } from '../../../../shared/paging/usePagedList.js';

const money = (value) => formatMoney(value || 0);

function titleCase(value) {
  return String(value || '—').replaceAll('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function aggregate(summary = [], predicate) {
  return summary
    .filter(predicate)
    .reduce((total, row) => total + Number(row.withheld_amount || 0), 0);
}

function count(summary = [], predicate) {
  return summary
    .filter(predicate)
    .reduce((total, row) => total + Number(row.event_count || 0), 0);
}

function statusTone(status) {
  if (status === 'remitted') return 'success';
  if (status === 'open') return 'warning';
  if (status === 'voided') return 'danger';
  return 'muted';
}

export default function WithholdingWorkspace() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { http } = useApi();
  const api = useMemo(() => makeGhanaComplianceApi(http), [http]);

  const legacyTarget = {
    events: ROUTES.accountingTaxWithholdingEvents,
    certificates: ROUTES.accountingTaxWithholdingCertificates,
    returns: ROUTES.accountingTaxWithholdingReturns,
    remittances: ROUTES.accountingTaxWithholdingRemittances,
    reconciliation: ROUTES.accountingTaxWithholdingReconciliation,
  }[searchParams.get('view')];

  const [filters, setFilters] = useState({ regime: '', direction: '', fromDate: '', toDate: '' });
  const query = useMemo(
    () => Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== '')),
    [filters],
  );

  const dashboardQ = useQuery({
    queryKey: qk.ghanaWithholdingDashboard(query),
    queryFn: () => api.getWithholdingDashboard(query),
    staleTime: 20_000,
  });

  const eventsQ = usePagedList({
    queryKey: qk.ghanaWithholdingEvents({ ...query, status: 'open' }),
    list: (client) => makeGhanaComplianceApi(client).listWithholdingEvents({ ...query, status: 'open' }),
    staleTime: 20_000,
  });

  const dashboard = dashboardQ.data || {};
  const summary = dashboard.eventSummary || [];
  const openEvents = eventsQ.rows;
  const payableOpen = aggregate(summary, (row) => row.status === 'open' && row.direction === 'payable');
  const receivableOpen = aggregate(summary, (row) => row.status === 'open' && row.direction === 'receivable');
  const openCount = count(summary, (row) => row.status === 'open');
  const nextReturnDue = (dashboard.returnSummary || [])
    .map((row) => row.next_due_date)
    .filter(Boolean)
    .sort()[0] || null;

  const cards = [
    {
      label: 'Payable to GRA',
      value: money(payableOpen),
      helper: 'Open WHT and WHVAT liabilities',
      icon: Landmark,
      tone: payableOpen > 0 ? 'warning' : 'success',
    },
    {
      label: 'Tax credits receivable',
      value: money(receivableOpen),
      helper: 'Certificates expected or received',
      icon: ReceiptText,
      tone: receivableOpen > 0 ? 'info' : 'muted',
    },
    {
      label: 'Open events',
      value: String(openCount),
      helper: 'Statutory events awaiting completion',
      icon: FileCheck2,
      tone: openCount > 0 ? 'warning' : 'success',
    },
    {
      label: 'Vendors over threshold',
      value: String(Number(dashboard.vendorsOverThreshold || 0)),
      helper: 'Threshold position requiring review',
      icon: BadgeDollarSign,
      tone: Number(dashboard.vendorsOverThreshold || 0) > 0 ? 'warning' : 'muted',
    },
  ];

  const columns = [
    {
      header: 'Date / source',
      render: (row) => (
        <div>
          <div className="font-medium text-slate-900">{cellText(row.event_date) || '—'}</div>
          <div className="text-xs text-slate-500">{row.source_document_no || titleCase(row.source_type || 'manual')}</div>
        </div>
      ),
    },
    {
      header: 'Partner',
      render: (row) => (
        <div>
          <div className="font-medium text-slate-900">{row.partner_name || '—'}</div>
          <div className="text-xs text-slate-500">{row.category_code || '—'}</div>
        </div>
      ),
    },
    {
      header: 'Regime',
      render: (row) => <Badge tone={row.regime === 'vat_withholding' ? 'info' : 'muted'}>{row.regime === 'vat_withholding' ? 'WHVAT' : 'Income WHT'}</Badge>,
    },
    { header: 'Direction', render: (row) => titleCase(row.direction) },
    { header: 'Taxable basis', className: 'text-right', render: (row) => money(row.taxable_basis) },
    { header: 'Withheld', className: 'text-right', render: (row) => <span className="font-semibold">{money(row.withheld_amount)}</span> },
    { header: 'Status', render: (row) => <Badge tone={statusTone(row.status)}>{titleCase(row.status)}</Badge> },
  ];

  if (legacyTarget) return <Navigate to={legacyTarget} replace />;

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="text-sm font-semibold text-brand-deep">Withholding control</div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">WHT & WHVAT</h1>
          <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-500">
            One statutory lifecycle from the source transaction to certificate, remittance, return and reconciliation.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button leftIcon={Plus} variant="outline" onClick={() => navigate(ROUTES.accountingTaxWithholdingCertificates)}>
            Record certificate
          </Button>
          <Button rightIcon={ArrowRight} onClick={() => navigate(ROUTES.accountingTaxWithholdingRemittances)}>
            Prepare remittance
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <ContentCard key={card.label}>
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">{card.label}</div>
                <FitText className="mt-2 text-2xl font-bold tracking-tight text-slate-950" size="2xl">{card.value}</FitText>
                <div className="mt-1 text-xs leading-5 text-slate-500">{card.helper}</div>
              </div>
              <div className="rounded-xl bg-slate-50 p-2.5 text-slate-600 ring-1 ring-slate-100">
                <card.icon className="h-5 w-5" />
              </div>
            </div>
            {card.tone !== 'muted' ? <div className="mt-3"><Badge tone={card.tone}>{card.tone === 'success' ? 'Clear' : 'Review'}</Badge></div> : null}
          </ContentCard>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_280px]">
        <ContentCard title="Open withholding events" actions={<Badge tone={openEvents.length ? 'warning' : 'success'}>{openEvents.length} open</Badge>}>
          <div className="mb-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <Select
              label="Regime"
              value={filters.regime}
              onChange={(e) => setFilters((current) => ({ ...current, regime: e.target.value }))}
              options={[{ value: '', label: 'All regimes' }, { value: 'income_wht', label: 'Income WHT' }, { value: 'vat_withholding', label: 'VAT withholding (WHVAT)' }]}
            />
            <Select
              label="Direction"
              value={filters.direction}
              onChange={(e) => setFilters((current) => ({ ...current, direction: e.target.value }))}
              options={[{ value: '', label: 'All directions' }, { value: 'payable', label: 'Payable to GRA' }, { value: 'receivable', label: 'Tax credit receivable' }]}
            />
            <Input label="From" type="date" value={filters.fromDate} onChange={(e) => setFilters((current) => ({ ...current, fromDate: e.target.value }))} />
            <Input label="To" type="date" value={filters.toDate} onChange={(e) => setFilters((current) => ({ ...current, toDate: e.target.value }))} />
          </div>

          <DataTable
            columns={columns}
            rows={openEvents}
            pager={eventsQ.pager}
            isLoading={eventsQ.isLoading || dashboardQ.isLoading}
            emptyTitle="No open withholding events"
            emptyDescription="All captured WHT and WHVAT events in this view are complete."
          />

          <div className="mt-4 flex justify-end">
            <Button rightIcon={ArrowRight} variant="ghost" onClick={() => navigate(ROUTES.accountingTaxWithholdingEvents)}>
              View complete event register
            </Button>
          </div>
        </ContentCard>

        <div className="space-y-6">
          <ContentCard title="Next filing point">
            <div className="text-sm">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">Withholding return</div>
              <div className="mt-2 text-lg font-bold text-slate-950">{nextReturnDue ? String(nextReturnDue).slice(0, 10) : 'No open due date'}</div>
              <Button rightIcon={ArrowRight} variant="ghost" className="mt-3 px-0" onClick={() => navigate(ROUTES.accountingTaxWithholdingReturns)}>
                Open returns
              </Button>
            </div>
          </ContentCard>

          <ContentCard title="Control check">
            <p className="text-sm leading-6 text-slate-500">
              Reconcile statutory open events to the withholding control accounts before filing or closing the period.
            </p>
            <Button leftIcon={ArrowUpRight} variant="outline" className="mt-4 w-full" onClick={() => navigate(ROUTES.accountingTaxWithholdingReconciliation)}>
              Open reconciliation
            </Button>
          </ContentCard>

          <Button leftIcon={RefreshCw} variant="outline" className="w-full" onClick={() => { dashboardQ.refetch(); eventsQ.refetch(); }}>
            Refresh withholding
          </Button>
        </div>
      </div>
    </div>
  );
}
