import React, { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, BarChart3, Camera, Edit3, LayoutDashboard, RotateCcw, Save, Type, X } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useApi } from '../../../shared/hooks/useApi.js';
import { makeDashboardApi } from '../../../shared/dashboard/dashboard.api.js';
import { resolveDashboardFilters } from '../../../shared/dashboard/dashboardFilters.js';
import { DashboardGrid } from '../components/DashboardGrid.jsx';
import { DashboardFiltersBar } from '../components/DashboardFiltersBar.jsx';
import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { DashboardTypographyPicker } from '../../../shared/dashboard/DashboardTypographyPicker.jsx';
import { ChartStylePicker, ChartTypePicker } from '../../../shared/dashboard/ChartPickers.jsx';

// Personal (this device) look-and-feel overrides, kept per dashboard until saved for everyone.
const typoKey=(id)=>`aptbooks.dashboard.typography.${id}`;
const chartsKey=(id)=>`aptbooks.dashboard.charts.${id}`;
function readLocal(key){try{return JSON.parse(localStorage.getItem(key)||'null');}catch{return null;}}
function writeLocal(key,value){try{if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,JSON.stringify(value));}catch{/* ignore */}}

function toWidgets(rows=[],types={}){return rows.map(w=>({...w,metricKey:w.metric_key,visualization:types[w.id]||w.visualization||w.widget_type,config:w.config_json||{},position:w.position_json||{}}));}

function StylePanel({icon:Icon,title,onClose,children,personal,canEdit,saving,onReset,onSave}){
  return <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
    <div className="mb-3 flex items-center justify-between gap-2"><div className="flex items-center gap-2 text-sm font-semibold text-slate-900"><Icon className="h-4 w-4 text-brand-primary"/>{title}</div><Button variant="ghost" size="sm" iconOnly leftIcon={X} onClick={onClose}>Close</Button></div>
    {children}
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
      <p className="text-xs text-slate-500">{personal?'Your changes are saved on this device.':'Showing the dashboard\'s saved settings.'}{canEdit?' Use "Save for everyone" to make them the dashboard default.':''}</p>
      <div className="flex gap-2">{personal?<Button variant="outline" size="sm" leftIcon={RotateCcw} onClick={onReset}>Reset</Button>:null}{canEdit&&personal?<Button size="sm" leftIcon={Save} loading={saving} onClick={onSave}>Save for everyone</Button>:null}</div>
    </div>
  </div>;
}

export default function DashboardViewer(){
  const {dashboardId}=useParams();const {http}=useApi();const api=useMemo(()=>makeDashboardApi(http),[http]);
  const q=useQuery({queryKey:['dashboard',dashboardId],queryFn:()=>api.get(dashboardId)});
  const [filters,setFilters]=useState({preset:'this_month'});
  useEffect(()=>{if(q.data?.dashboard?.default_filters_json)setFilters(q.data.dashboard.default_filters_json);},[q.data]);
  const resolved=resolveDashboardFilters(filters);
  async function snapshot(){await api.snapshots.create(dashboardId,{filters:resolved});}

  const [panel,setPanel]=useState(null);
  const [personalTypo,setPersonalTypo]=useState(()=>readLocal(typoKey(dashboardId)));
  const [personalCharts,setPersonalCharts]=useState(()=>readLocal(chartsKey(dashboardId)));
  const [saving,setSaving]=useState(false);
  useEffect(()=>{setPersonalTypo(readLocal(typoKey(dashboardId)));setPersonalCharts(readLocal(chartsKey(dashboardId)));},[dashboardId]);
  const metricsQ=useQuery({queryKey:['dashboard-metrics'],queryFn:()=>api.metrics.list(),staleTime:300_000,enabled:panel==='charts'});
  const allowedByKey=useMemo(()=>new Map((metricsQ.data||[]).map(m=>[m.key,m.allowedVisualizations||[]])),[metricsQ.data]);

  function changeTypo(next){setPersonalTypo(next);writeLocal(typoKey(dashboardId),next);}
  function resetTypo(){setPersonalTypo(null);writeLocal(typoKey(dashboardId),null);}
  function changeCharts(next){setPersonalCharts(next);writeLocal(chartsKey(dashboardId),next);}
  function resetCharts(){setPersonalCharts(null);writeLocal(chartsKey(dashboardId),null);}

  async function saveForEveryone(part){
    const cur=q.data;if(!cur)return;const saved=cur.dashboard.layout_json||{};
    const typography=part==='fonts'?(personalTypo||{}):(saved.typography||{});
    const pc=part==='charts'?(personalCharts||{}):{};
    const charts=part==='charts'?{palette:pc.palette,showValues:pc.showValues}:(saved.charts||{});
    const types=pc.types||{};
    setSaving(true);
    try{
      await api.saveDesign(dashboardId,{name:cur.dashboard.name,description:cur.dashboard.description,visibility:cur.dashboard.visibility,version:cur.dashboard.version,defaultFilters:cur.dashboard.default_filters_json||{},typography,charts,
        widgets:(cur.widgets||[]).map(w=>({title:w.title,metricKey:w.metric_key,visualization:types[w.id]||w.visualization||w.widget_type,config:w.config_json||{},position:w.position_json||{}}))});
      if(part==='fonts')resetTypo();else resetCharts();
      await q.refetch();setPanel(null);
    }finally{setSaving(false);}
  }

  if(q.isLoading)return <div className="p-8 text-sm text-slate-500">Loading dashboard…</div>;
  if(q.isError)return <div className="p-8 text-sm text-rose-600">Dashboard could not be loaded.</div>;
  const d=q.data.dashboard;
  const typography=personalTypo??d.layout_json?.typography??{};
  const savedCharts=d.layout_json?.charts||{};
  const chartStyle=personalCharts?{palette:personalCharts.palette,showValues:personalCharts.showValues}:savedCharts;
  const types=personalCharts?.types||{};
  const widgets=toWidgets(q.data.widgets,types);
  const toggle=(name)=>setPanel(p=>p===name?null:name);

  return <div className="app-page space-y-4">
    <PageHeader title={d.name} subtitle={d.description||'Custom AptBooks dashboard'} icon={LayoutDashboard} actions={<div className="flex flex-wrap gap-2">
      <Link to="/analytics/dashboards"><Button variant="outline" size="sm" leftIcon={ArrowLeft}>Studio</Button></Link>
      <Button variant={panel==='fonts'?'primary':'outline'} size="sm" leftIcon={Type} onClick={()=>toggle('fonts')}>Fonts</Button>
      <Button variant={panel==='charts'?'primary':'outline'} size="sm" leftIcon={BarChart3} onClick={()=>toggle('charts')}>Charts</Button>
      <Button variant="outline" size="sm" leftIcon={Camera} onClick={snapshot}>Snapshot</Button>
      {d.can_edit?<Link to={`/analytics/dashboards/${dashboardId}/edit`}><Button size="sm" leftIcon={Edit3}>Edit design</Button></Link>:null}
    </div>}/>
    {panel==='fonts'?<StylePanel icon={Type} title="Fonts & text size" onClose={()=>setPanel(null)} personal={Boolean(personalTypo)} canEdit={d.can_edit} saving={saving} onReset={resetTypo} onSave={()=>saveForEveryone('fonts')}>
      <DashboardTypographyPicker value={typography} onChange={changeTypo} columns={3}/>
    </StylePanel>:null}
    {panel==='charts'?<StylePanel icon={BarChart3} title="Charts" onClose={()=>setPanel(null)} personal={Boolean(personalCharts)} canEdit={d.can_edit} saving={saving} onReset={resetCharts} onSave={()=>saveForEveryone('charts')}>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,22rem)_1fr]">
        <ChartStylePicker value={chartStyle} onChange={(next)=>changeCharts({...(personalCharts||{}),palette:next.palette,showValues:next.showValues,types})}/>
        <div>
          <span className="mb-1.5 block text-xs font-medium text-slate-600">Chart type for each widget</span>
          {metricsQ.isLoading?<div className="text-xs text-slate-500">Loading chart options…</div>:
          <div className="max-h-80 space-y-2 overflow-auto pr-1">{widgets.map((w)=>{const allowed=allowedByKey.get(w.metricKey)||[];return <div key={w.id} className="rounded-xl border border-slate-100 p-2">
            <div className="mb-1.5 truncate text-xs font-semibold text-slate-800">{w.title}</div>
            {allowed.length>1?<ChartTypePicker size="sm" options={allowed} value={w.visualization} onChange={(v)=>changeCharts({palette:chartStyle.palette,showValues:chartStyle.showValues,...(personalCharts||{}),types:{...types,[w.id]:v}})}/>:<div className="text-xs text-slate-500">This metric has one view only.</div>}
          </div>;})}</div>}
        </div>
      </div>
    </StylePanel>:null}
    <DashboardFiltersBar value={filters} onChange={setFilters}/>
    <DashboardGrid widgets={widgets} filters={resolved} typography={typography} charts={chartStyle}/>
  </div>;
}
