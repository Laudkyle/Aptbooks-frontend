import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, ArrowUpRight, BarChart3, Loader2, LockKeyhole } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApi } from '../hooks/useApi.js';
import { makeDashboardApi } from './dashboard.api.js';
import { formatMoney } from '../utils/formatMoney.js';

function asNumber(value) {
  const n=Number(value); return Number.isFinite(n)?n:0;
}
function pointsOf(data) {
  if (!data) return [];
  if (data.kind==='series') return (data.points||[]).map((p)=>({label:String(p.label??''),value:asNumber(p.value),currencyCode:p.currencyCode}));
  if (data.kind==='table') return (data.rows||[]).filter((r)=>r.value!==undefined).map((r)=>({label:String(r.label??r.currency_code??''),value:asNumber(r.value),currencyCode:r.currencyCode||r.currency_code}));
  return [];
}
function formatValue(value,type,currencyCode) {
  if (type==='money') return formatMoney(value,currencyCode||'GHS');
  if (type==='money_multi_currency') return currencyCode?formatMoney(value,currencyCode):new Intl.NumberFormat(undefined,{maximumFractionDigits:2}).format(asNumber(value));
  if (type==='percent') return `${asNumber(value).toLocaleString(undefined,{maximumFractionDigits:1})}%`;
  return asNumber(value).toLocaleString();
}

function BarVisual({points,type}) {
  const max=Math.max(1,...points.map(p=>Math.abs(p.value)));
  if(!points.length)return <EmptyVisual/>;
  return <div className="space-y-2 pt-2">{points.slice(0,10).map((p)=><div key={`${p.label}-${p.currencyCode||''}`} className="grid grid-cols-[7rem_1fr_auto] items-center gap-2 text-xs">
    <div className="truncate text-slate-600" title={p.label}>{p.label}</div>
    <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-brand-primary" style={{width:`${Math.max(2,Math.abs(p.value)/max*100)}%`}} /></div>
    <div className="font-semibold text-slate-800">{formatValue(p.value,type,p.currencyCode)}</div>
  </div>)}</div>;
}
function LineVisual({points,type}) {
  if(points.length<2)return <BarVisual points={points} type={type}/>;
  const width=420,height=128,pad=12;const vals=points.map(p=>p.value);const min=Math.min(...vals),max=Math.max(...vals);const spread=max-min||1;
  const coords=points.map((p,i)=>({x:pad+(i*(width-pad*2))/(points.length-1),y:height-pad-((p.value-min)/spread)*(height-pad*2)}));
  const path=coords.map((p,i)=>`${i?'L':'M'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  return <div className="pt-3"><svg viewBox={`0 0 ${width} ${height}`} className="h-32 w-full" role="img" aria-label="Metric trend"><path d={path} fill="none" stroke="currentColor" strokeWidth="3" className="text-brand-primary"/>{coords.map((p,i)=><circle key={i} cx={p.x} cy={p.y} r="3" fill="currentColor" className="text-brand-primary"/>)}</svg><div className="flex justify-between gap-2 text-[10px] text-slate-500"><span>{points[0]?.label}</span><span className="font-semibold text-slate-700">{formatValue(points.at(-1)?.value,type,points.at(-1)?.currencyCode)}</span><span>{points.at(-1)?.label}</span></div></div>;
}
function DonutVisual({points,type}) {
  const total=points.reduce((s,p)=>s+Math.max(0,p.value),0)||1;let cursor=0;const palette=['#15803d','#0f766e','#2563eb','#7c3aed','#ca8a04','#dc2626'];const stops=points.slice(0,6).map((p,i)=>{const start=cursor;cursor+=Math.max(0,p.value)/total*360;return `${palette[i%palette.length]} ${start}deg ${cursor}deg`;});
  if(!points.length)return <EmptyVisual/>;
  return <div className="flex items-center gap-5 pt-3"><div className="h-28 w-28 shrink-0 rounded-full" style={{background:`conic-gradient(${stops.join(',')})`}}><div className="m-[22px] h-[68px] w-[68px] rounded-full bg-white" /></div><div className="min-w-0 flex-1 space-y-1.5">{points.slice(0,6).map((p,i)=><div key={`${p.label}-${i}`} className="flex items-center justify-between gap-2 text-xs"><span className="truncate text-slate-600">{p.label}</span><span className="font-semibold text-slate-800">{formatValue(p.value,type,p.currencyCode)}</span></div>)}</div></div>;
}
function TableVisual({data,type}) {
  const rows=data?.kind==='table'?(data.rows||[]):pointsOf(data);
  if(!rows.length)return <EmptyVisual/>;
  const cols=Object.keys(rows[0]||{}).filter(k=>!['id'].includes(k)).slice(0,5);
  return <div className="mt-3 overflow-auto rounded-xl border border-slate-100"><table className="w-full text-left text-xs"><thead className="bg-slate-50 text-slate-500"><tr>{cols.map(c=><th key={c} className="px-3 py-2 font-medium">{c.replaceAll('_',' ')}</th>)}</tr></thead><tbody>{rows.slice(0,12).map((r,i)=><tr key={i} className="border-t border-slate-100">{cols.map(c=><td key={c} className="px-3 py-2 text-slate-700">{c==='value'?formatValue(r[c],type,r.currencyCode||r.currency_code):String(r[c]??'')}</td>)}</tr>)}</tbody></table></div>;
}
function EmptyVisual(){return <div className="flex h-24 items-center justify-center text-sm text-slate-400">No data for this selection</div>;}

function Visual({visualization,result}) {
  const data=result?.data;const type=result?.metric?.type;const points=pointsOf(data);
  if(visualization==='kpi'||visualization==='trend'||visualization==='progress'||visualization==='exception') {
    if(data?.kind==='scalar') {
      const severe=visualization==='exception'&&asNumber(data.value)>0;
      return <div className="pt-3"><div className={`text-3xl font-bold tracking-tight ${severe?'text-rose-600':'text-brand-deep'}`}>{formatValue(data.value,type,data.currencyCode)}</div><div className="mt-1 text-xs text-slate-500">Updated {new Date(result.generatedAt).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</div></div>;
    }
    return <BarVisual points={points} type={type}/>;
  }
  if(visualization==='line'||visualization==='area') return <LineVisual points={points} type={type}/>;
  if(visualization==='donut') return <DonutVisual points={points} type={type}/>;
  if(visualization==='table'||visualization==='aging') return <TableVisual data={data} type={type}/>;
  return <BarVisual points={points} type={type}/>;
}

export function MetricWidget({widget,globalFilters={},interactive=true,className=''}) {
  const {http}=useApi();const api=useMemo(()=>makeDashboardApi(http),[http]);
  const groupBy=widget?.config_json?.groupBy ?? widget?.config?.groupBy ?? null;
  const q=useQuery({queryKey:['dashboard-metric',widget.metric_key||widget.metricKey,groupBy,globalFilters],queryFn:()=>api.metrics.execute({key:widget.metric_key||widget.metricKey,groupBy,filters:globalFilters}),staleTime:30_000,retry:1});
  const meta=q.data?.metric;
  return <div className={`h-full rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm ${className}`}>
    <div className="flex items-start justify-between gap-3"><div className="min-w-0"><div className="truncate text-sm font-semibold text-slate-900">{widget.title||meta?.label||'Metric'}</div><div className="mt-0.5 line-clamp-1 text-xs text-slate-500">{meta?.description||widget.metric_key||widget.metricKey}</div></div>{interactive&&meta?.drilldown?<Link to={meta.drilldown} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-50 hover:text-brand-primary" title="Open source module"><ArrowUpRight className="h-4 w-4"/></Link>:<BarChart3 className="h-4 w-4 text-slate-300"/>}</div>
    {q.isLoading?<div className="flex h-28 items-center justify-center"><Loader2 className="h-5 w-5 animate-spin text-brand-primary"/></div>:q.isError?<div className="mt-4 flex min-h-24 items-center gap-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">{q.error?.response?.status===403?<LockKeyhole className="h-5 w-5 text-slate-400"/>:<AlertTriangle className="h-5 w-5 text-amber-500"/>}<span>{q.error?.response?.status===403?'Restricted metric':'Metric is temporarily unavailable.'}</span></div>:<Visual visualization={widget.visualization||widget.widget_type||'kpi'} result={q.data}/>} 
  </div>;
}
