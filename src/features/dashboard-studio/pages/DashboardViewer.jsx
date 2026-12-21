import React, { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Camera, Edit3, LayoutDashboard, RotateCcw, Save, Type, X } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useApi } from '../../../shared/hooks/useApi.js';
import { makeDashboardApi } from '../../../shared/dashboard/dashboard.api.js';
import { resolveDashboardFilters } from '../../../shared/dashboard/dashboardFilters.js';
import { DashboardGrid } from '../components/DashboardGrid.jsx';
import { DashboardFiltersBar } from '../components/DashboardFiltersBar.jsx';
import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { DashboardTypographyPicker } from '../../../shared/dashboard/DashboardTypographyPicker.jsx';

const typoKey=(id)=>`aptbooks.dashboard.typography.${id}`;
function readTypo(id){try{return JSON.parse(localStorage.getItem(typoKey(id))||'null');}catch{return null;}}

function toWidgets(rows=[]){return rows.map(w=>({...w,metricKey:w.metric_key,visualization:w.visualization||w.widget_type,config:w.config_json||{},position:w.position_json||{}}));}
export default function DashboardViewer(){const {dashboardId}=useParams();const {http}=useApi();const api=useMemo(()=>makeDashboardApi(http),[http]);const q=useQuery({queryKey:['dashboard',dashboardId],queryFn:()=>api.get(dashboardId)});const [filters,setFilters]=useState({preset:'this_month'});useEffect(()=>{if(q.data?.dashboard?.default_filters_json)setFilters(q.data.dashboard.default_filters_json);},[q.data]);const resolved=resolveDashboardFilters(filters);async function snapshot(){await api.snapshots.create(dashboardId,{filters:resolved});}
  const [fontsOpen,setFontsOpen]=useState(false);const [personalTypo,setPersonalTypo]=useState(()=>readTypo(dashboardId));const [savingTypo,setSavingTypo]=useState(false);
  useEffect(()=>{setPersonalTypo(readTypo(dashboardId));},[dashboardId]);
  function changeTypo(next){setPersonalTypo(next);try{localStorage.setItem(typoKey(dashboardId),JSON.stringify(next));}catch{/* ignore */}}
  function resetTypo(){setPersonalTypo(null);try{localStorage.removeItem(typoKey(dashboardId));}catch{/* ignore */}}
  async function saveTypoForEveryone(){const cur=q.data;if(!cur)return;setSavingTypo(true);try{await api.saveDesign(dashboardId,{name:cur.dashboard.name,description:cur.dashboard.description,visibility:cur.dashboard.visibility,version:cur.dashboard.version,defaultFilters:cur.dashboard.default_filters_json||{},typography:personalTypo||{},widgets:(cur.widgets||[]).map(w=>({title:w.title,metricKey:w.metric_key,visualization:w.visualization||w.widget_type,config:w.config_json||{},position:w.position_json||{}}))});resetTypo();await q.refetch();setFontsOpen(false);}finally{setSavingTypo(false);}}
  if(q.isLoading)return <div className="p-8 text-sm text-slate-500">Loading dashboard…</div>;if(q.isError)return <div className="p-8 text-sm text-rose-600">Dashboard could not be loaded.</div>;
  const d=q.data.dashboard;const typography=personalTypo??d.layout_json?.typography??{};return <div className="app-page space-y-4"><PageHeader title={d.name} subtitle={d.description||'Custom AptBooks dashboard'} icon={LayoutDashboard} actions={<div className="flex flex-wrap gap-2"><Link to="/analytics/dashboards"><Button variant="outline" size="sm" leftIcon={ArrowLeft}>Studio</Button></Link><Button variant={fontsOpen?'primary':'outline'} size="sm" leftIcon={Type} onClick={()=>setFontsOpen(o=>!o)}>Fonts</Button><Button variant="outline" size="sm" leftIcon={Camera} onClick={snapshot}>Snapshot</Button>{d.can_edit?<Link to={`/analytics/dashboards/${dashboardId}/edit`}><Button size="sm" leftIcon={Edit3}>Edit design</Button></Link>:null}</div>}/>{fontsOpen?<div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className="mb-3 flex items-center justify-between gap-2"><div className="flex items-center gap-2 text-sm font-semibold text-slate-900"><Type className="h-4 w-4 text-brand-primary"/>Fonts &amp; text size</div><Button variant="ghost" size="sm" iconOnly leftIcon={X} onClick={()=>setFontsOpen(false)}>Close</Button></div><DashboardTypographyPicker value={typography} onChange={changeTypo} columns={3}/><div className="mt-3 flex flex-wrap items-center justify-between gap-2"><p className="text-xs text-slate-500">{personalTypo?'Your changes are saved on this device.':'Showing the dashboard\'s saved fonts.'}{d.can_edit?' Use "Save for everyone" to make them the dashboard default.':''}</p><div className="flex gap-2">{personalTypo?<Button variant="outline" size="sm" leftIcon={RotateCcw} onClick={resetTypo}>Reset</Button>:null}{d.can_edit&&personalTypo?<Button size="sm" leftIcon={Save} loading={savingTypo} onClick={saveTypoForEveryone}>Save for everyone</Button>:null}</div></div></div>:null}<DashboardFiltersBar value={filters} onChange={setFilters}/><DashboardGrid widgets={toWidgets(q.data.widgets)} filters={resolved} typography={typography}/></div>;
}
