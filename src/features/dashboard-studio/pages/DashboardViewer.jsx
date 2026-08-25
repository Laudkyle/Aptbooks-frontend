import React, { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Camera, Edit3, LayoutDashboard } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useApi } from '../../../shared/hooks/useApi.js';
import { makeDashboardApi } from '../../../shared/dashboard/dashboard.api.js';
import { resolveDashboardFilters } from '../../../shared/dashboard/dashboardFilters.js';
import { DashboardGrid } from '../components/DashboardGrid.jsx';
import { DashboardFiltersBar } from '../components/DashboardFiltersBar.jsx';
import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';

function toWidgets(rows=[]){return rows.map(w=>({...w,metricKey:w.metric_key,visualization:w.visualization||w.widget_type,config:w.config_json||{},position:w.position_json||{}}));}
export default function DashboardViewer(){const {dashboardId}=useParams();const {http}=useApi();const api=useMemo(()=>makeDashboardApi(http),[http]);const q=useQuery({queryKey:['dashboard',dashboardId],queryFn:()=>api.get(dashboardId)});const [filters,setFilters]=useState({preset:'this_month'});useEffect(()=>{if(q.data?.dashboard?.default_filters_json)setFilters(q.data.dashboard.default_filters_json);},[q.data]);const resolved=resolveDashboardFilters(filters);async function snapshot(){await api.snapshots.create(dashboardId,{filters:resolved});}
  if(q.isLoading)return <div className="p-8 text-sm text-slate-500">Loading dashboard…</div>;if(q.isError)return <div className="p-8 text-sm text-rose-600">Dashboard could not be loaded.</div>;
  const d=q.data.dashboard;return <div className="app-page space-y-4"><PageHeader title={d.name} subtitle={d.description||'Custom AptBooks dashboard'} icon={LayoutDashboard} actions={<div className="flex flex-wrap gap-2"><Link to="/analytics/dashboards"><Button variant="outline" size="sm" leftIcon={ArrowLeft}>Studio</Button></Link><Button variant="outline" size="sm" leftIcon={Camera} onClick={snapshot}>Snapshot</Button>{d.can_edit?<Link to={`/analytics/dashboards/${dashboardId}/edit`}><Button size="sm" leftIcon={Edit3}>Edit design</Button></Link>:null}</div>}/><DashboardFiltersBar value={filters} onChange={setFilters}/><DashboardGrid widgets={toWidgets(q.data.widgets)} filters={resolved}/></div>;
}
