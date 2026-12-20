import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  BookOpen,
  FileText,
  Scale,
  BarChart3,
  ArrowLeftRight,
  Bell,
  Shield,
  Search,
  ShieldCheck, ArrowUpRight, Eye
} from 'lucide-react';
import { ROUTES } from '../app/constants/routes.js';
import { PERMISSIONS } from '../app/constants/permissions.js';
import { PermissionGate } from '../app/routes/route-guards.jsx';
import { useAuth } from '../shared/hooks/useAuth.js';
import { useApi } from '../shared/hooks/useApi.js';
import { makeGhanaComplianceApi } from '../features/accounting/tax/api/ghanaCompliance.api.js';
import { ContentCard } from '../shared/components/layout/ContentCard.jsx';
import { PageHeader } from '../shared/components/layout/PageHeader.jsx';
import { Button } from '../shared/components/ui/Button.jsx';
import { DashboardPlacementSlot } from '../shared/dashboard/DashboardPlacementSlot.jsx';


function GhanaComplianceCard() {
  const { http } = useApi();
  const api = useMemo(() => makeGhanaComplianceApi(http), [http]);
  const q = useQuery({ queryKey: ['tax','ghana','readiness'], queryFn: () => api.getReadiness(), staleTime: 60_000 });
  const r = q.data;
  return (
    <ContentCard title="Ghana Compliance" actions={<Link to={ROUTES.accountingTaxGhana}><Button leftIcon={ArrowUpRight} variant="ghost" size="sm">Open</Button></Link>}>
      {q.isLoading ? <div className="text-sm text-slate-500">Checking compliance readiness…</div> : q.isError ? <div className="text-sm text-slate-500">Compliance readiness is unavailable.</div> : (
        <Link to={ROUTES.accountingTaxGhana} className="app-surface flex items-center justify-between gap-4 p-4 hover:bg-white">
          <span className="flex items-center gap-3"><span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-primary/10 text-brand-deep"><ShieldCheck className="h-5 w-5" /></span><span><span className="block text-2xl font-bold text-brand-deep">{r?.score ?? 0}%</span><span className="block text-xs text-slate-600">{r?.blockers?.length ?? 0} blockers · {r?.warnings?.length ?? 0} warnings</span></span></span>
          <span className="text-sm font-semibold text-brand-primary">Review →</span>
        </Link>
      )}
    </ContentCard>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="app-page">
      <PageHeader
        title="Dashboard"
        subtitle={`Signed in as ${user?.email ?? '—'}`}
        actions={
          <div className="flex items-center gap-2">
            <Button leftIcon={FileText} variant="primary" size="sm" onClick={() => navigate(ROUTES.accountingJournals)}>
              New journal
            </Button>
            <Button leftIcon={Search} variant="outline" size="sm" onClick={() => navigate(ROUTES.search)}>
              Search
            </Button>
          </div>
        }
      />

      <PermissionGate any={[PERMISSIONS.reportingDashboardsRead, PERMISSIONS.reportingDashboardsManage]} fallback={null}>
        <DashboardPlacementSlot locationKey="home" title="My dashboard workspace" embedded={false} />
      </PermissionGate>

      <div className="grid gap-4 lg:grid-cols-4">
        <div className="app-kpi">
          <div className="app-kpi-label">Accounting period</div>
          <div className="app-kpi-value">Current</div>
          <div className="mt-2 text-xs text-slate-600">Select and close periods from Accounting → Periods.</div>
        </div>
        <div className="app-kpi">
          <div className="app-kpi-label">Journals workflow</div>
          <div className="app-kpi-value">Draft → Post</div>
          <div className="mt-2 text-xs text-slate-600">Submit, approve, and post with guarded actions.</div>
        </div>
        <div className="app-kpi">
          <div className="app-kpi-label">Statements</div>
          <div className="app-kpi-value">Ready</div>
          <div className="mt-2 text-xs text-slate-600">P&L, balance sheet, cash flow, changes in equity.</div>
        </div>
        <div className="app-kpi">
          <div className="app-kpi-label">Ops</div>
          <div className="app-kpi-value">Healthy</div>
          <div className="mt-2 text-xs text-slate-600">Utilities expose health, errors, scheduler and logs.</div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <ContentCard
          title="Accounting"
          actions={<Link to={ROUTES.accountingCoa}><Button leftIcon={ArrowUpRight} variant="ghost" size="sm">Open</Button></Link>}
        >
          <div className="grid gap-2">
            <Link className="group flex items-center justify-between rounded-xl border border-border-subtle bg-white/60 px-4 py-3 shadow-sm transition hover:bg-white" to={ROUTES.accountingCoa}>
              <span className="flex items-center gap-3">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand-primary/10 text-brand-deep">
                  <BookOpen className="h-4 w-4" />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-brand-deep">Chart of Accounts</span>
                  <span className="block text-xs text-slate-600">Create, edit, archive accounts</span>
                </span>
              </span>
              <span className="text-xs text-slate-500 group-hover:text-slate-700">→</span>
            </Link>

            <Link className="group flex items-center justify-between rounded-xl border border-border-subtle bg-white/60 px-4 py-3 shadow-sm transition hover:bg-white" to={ROUTES.accountingJournals}>
              <span className="flex items-center gap-3">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand-primary/10 text-brand-deep">
                  <FileText className="h-4 w-4" />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-brand-deep">Journals</span>
                  <span className="block text-xs text-slate-600">Draft, submit, approve, post, void</span>
                </span>
              </span>
              <span className="text-xs text-slate-500 group-hover:text-slate-700">→</span>
            </Link>

            <Link className="group flex items-center justify-between rounded-xl border border-border-subtle bg-white/60 px-4 py-3 shadow-sm transition hover:bg-white" to={ROUTES.accountingTrialBalance}>
              <span className="flex items-center gap-3">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand-primary/10 text-brand-deep">
                  <Scale className="h-4 w-4" />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-brand-deep">Trial Balance</span>
                  <span className="block text-xs text-slate-600">Balances and activity for periods</span>
                </span>
              </span>
              <span className="text-xs text-slate-500 group-hover:text-slate-700">→</span>
            </Link>
          </div>
        </ContentCard>

        <ContentCard title="Reports" actions={<Link to={ROUTES.accountingPnL}><Button leftIcon={Eye} variant="ghost" size="sm">View</Button></Link>}>
          <div className="grid gap-2">
            <Link className="app-surface flex items-center gap-3 p-4 hover:bg-white" to={ROUTES.accountingPnL}>
              <BarChart3 className="h-4 w-4 text-slate-600" />
              <div>
                <div className="text-sm font-semibold text-brand-deep">Statements</div>
                <div className="text-xs text-slate-600">P&L, balance sheet, cash flow and equity</div>
              </div>
            </Link>
            <Link className="app-surface flex items-center gap-3 p-4 hover:bg-white" to={ROUTES.accountingFx}>
              <ArrowLeftRight className="h-4 w-4 text-slate-600" />
              <div>
                <div className="text-sm font-semibold text-brand-deep">FX</div>
                <div className="text-xs text-slate-600">Rate types, rates, effective lookups</div>
              </div>
            </Link>
          </div>
        </ContentCard>

        <ContentCard title="Work queue" actions={<Link to={ROUTES.notifications}><Button leftIcon={ArrowUpRight} variant="ghost" size="sm">Open</Button></Link>}>
          <div className="grid gap-2">
            <Link className="app-surface flex items-center gap-3 p-4 hover:bg-white" to={ROUTES.notifications}>
              <Bell className="h-4 w-4 text-slate-600" />
              <div>
                <div className="text-sm font-semibold text-brand-deep">Notifications</div>
                <div className="text-xs text-slate-600">Track system and workflow events</div>
              </div>
            </Link>
            <Link className="app-surface flex items-center gap-3 p-4 hover:bg-white" to={ROUTES.approvalsInbox}>
              <Shield className="h-4 w-4 text-slate-600" />
              <div>
                <div className="text-sm font-semibold text-brand-deep">Approvals</div>
                <div className="text-xs text-slate-600">Review and act on pending items</div>
              </div>
            </Link>
          </div>
        </ContentCard>
      </div>

      <PermissionGate any={[PERMISSIONS.taxGhanaReadinessRead]} fallback={null}>
        <GhanaComplianceCard />
      </PermissionGate>
    </div>
  );
}
