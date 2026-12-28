import React, { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { LayoutDashboard, Settings2 } from 'lucide-react';
import { useApi } from '../hooks/useApi.js';
import { usePermissions } from '../hooks/usePermissions.js';
import { makeDashboardApi } from './dashboard.api.js';
import { resolveDashboardFilters } from './dashboardFilters.js';
import { DashboardDisplayGrid } from './DashboardDisplayGrid.jsx';

export function DashboardPlacementSlot({ locationKey, title = 'Custom dashboards', embedded = true }) {
  const { http } = useApi();
  const api = useMemo(() => makeDashboardApi(http), [http]);
  const { can } = usePermissions();
  const placements = useQuery({
    queryKey: ['dashboard-location', locationKey],
    queryFn: () => api.placements.forLocation(locationKey),
    enabled: can('reporting.dashboards.read'),
    staleTime: 60_000,
    retry: false,
  });
  const dashboards = Array.isArray(placements.data) ? placements.data : [];
  const [selectedId, setSelectedId] = useState(null);
  useEffect(() => {
    if (!dashboards.length) { setSelectedId(null); return; }
    if (!dashboards.some((d) => d.id === selectedId)) {
      setSelectedId((dashboards.find((d) => d.is_default) || dashboards[0]).id);
    }
  }, [dashboards, selectedId]);
  const definition = useQuery({
    queryKey: ['placed-dashboard', selectedId],
    queryFn: () => api.get(selectedId),
    enabled: Boolean(selectedId),
    staleTime: 30_000,
    retry: false,
  });
  if (placements.isLoading || placements.isError || !dashboards.length) return null;
  const current = definition.data;
  return (
    <section className={embedded ? 'space-y-3' : 'space-y-4'}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-brand-primary/10 text-brand-primary"><LayoutDashboard className="h-4 w-4" /></span>
          <div>
            <div className="text-sm font-semibold text-slate-900">{title}</div>
            <div className="text-xs text-slate-500">Your approved cross-module analytics for this workspace.</div>
          </div>
        </div>
        <Link to="/analytics/dashboards" className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-primary hover:underline"><Settings2 className="h-3.5 w-3.5" />Manage dashboards</Link>
      </div>
      {dashboards.length > 1 ? <div className="flex flex-wrap gap-2">{dashboards.map((d) => <button key={d.id} type="button" onClick={() => setSelectedId(d.id)} className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${selectedId === d.id ? 'bg-brand-primary text-white' : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}>{d.name}</button>)}</div> : null}
      {definition.isLoading ? <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">Loading dashboard…</div> : definition.isError ? <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-500">This dashboard is temporarily unavailable.</div> : current ? <DashboardDisplayGrid widgets={current.widgets || []} filters={resolveDashboardFilters(current.dashboard?.default_filters_json || {})} compact={embedded} typography={current.dashboard?.layout_json?.typography} charts={current.dashboard?.layout_json?.charts} /> : null}
    </section>
  );
}
