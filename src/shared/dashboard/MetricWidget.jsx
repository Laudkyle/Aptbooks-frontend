import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, ArrowUpRight, BarChart3, Loader2, LockKeyhole } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApi } from '../hooks/useApi.js';
import { makeDashboardApi } from './dashboard.api.js';
import { formatMoney } from '../utils/formatMoney.js';
import { clampScale } from '../styles/typography.js';
import { DEFAULT_PALETTE, paletteColors, useDashboardCharts } from './chartStyles.js';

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

function BarVisual({points,type,style}) {
  const max=Math.max(1,...points.map(p=>Math.abs(p.value)));
  if(!points.length)return <EmptyVisual/>;
  return <div className="space-y-2 pt-2">{points.slice(0,10).map((p,i)=><div key={`${p.label}-${p.currencyCode||''}`} className={`grid ${style.showValues?'grid-cols-[minmax(2.5rem,7rem)_minmax(1.5rem,1fr)_minmax(0,max-content)]':'grid-cols-[minmax(2.5rem,7rem)_minmax(1.5rem,1fr)]'} items-center gap-2 text-xs`} title={`${p.label}: ${formatValue(p.value,type,p.currencyCode)}`}>
    <div className="truncate text-slate-600" title={p.label}>{p.label}</div>
    <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full" style={{width:`${Math.max(2,Math.abs(p.value)/max*100)}%`,background:style.multi?style.colors[i%style.colors.length]:style.colors[0]}} /></div>
    {style.showValues?<div className="min-w-0 truncate text-right font-semibold text-slate-800" title={formatValue(p.value,type,p.currencyCode)}>{formatValue(p.value,type,p.currencyCode)}</div>:null}
  </div>)}</div>;
}
function ColumnVisual({points,type,style}) {
  if(!points.length)return <EmptyVisual/>;
  const shown=points.slice(-12);const max=Math.max(1,...shown.map(p=>Math.abs(p.value)));
  return <div className="flex h-36 items-end gap-1.5 pt-3">{shown.map((p,i)=><div key={`${p.label}-${i}`} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1" title={`${p.label}: ${formatValue(p.value,type,p.currencyCode)}`}>
    {style.showValues?<div className="w-full truncate text-center text-[length:var(--text-xs)] font-semibold text-slate-700">{compact(p.value,type)}</div>:null}
    <div className="w-full max-w-10 rounded-t-md" style={{height:`${Math.max(3,Math.abs(p.value)/max*100)}%`,maxHeight:'calc(100% - 2.5rem)',background:style.multi?style.colors[i%style.colors.length]:style.colors[0]}}/>
    <div className="w-full truncate text-center text-[length:var(--text-xs)] text-slate-500">{p.label}</div>
  </div>)}</div>;
}
function compact(value,type){const n=asNumber(value);if(type==='percent')return `${n.toLocaleString(undefined,{maximumFractionDigits:1})}%`;return new Intl.NumberFormat(undefined,{notation:'compact',maximumFractionDigits:1}).format(n);}
function LineVisual({points,type,style,area=false}) {
  if(points.length<2)return <ColumnVisual points={points} type={type} style={style}/>;
  const width=420,height=128,pad=14;const vals=points.map(p=>p.value);const min=Math.min(0,...vals),max=Math.max(...vals);const spread=max-min||1;
  const coords=points.map((p,i)=>({x:pad+(i*(width-pad*2))/(points.length-1),y:height-pad-((p.value-min)/spread)*(height-pad*2)}));
  const path=coords.map((p,i)=>`${i?'L':'M'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const fillPath=`${path} L ${coords.at(-1).x.toFixed(1)} ${height-pad} L ${coords[0].x.toFixed(1)} ${height-pad} Z`;
  const color=style.colors[0];const gid=`area-${Math.random().toString(36).slice(2,8)}`;
  return <div className="pt-3"><svg viewBox={`0 0 ${width} ${height}`} className="h-32 w-full" role="img" aria-label="Metric trend">{area?<><defs><linearGradient id={gid} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity="0.35"/><stop offset="100%" stopColor={color} stopOpacity="0.02"/></linearGradient></defs><path d={fillPath} fill={`url(#${gid})`}/></>:null}<path d={path} fill="none" stroke={color} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/>{coords.map((p,i)=><circle key={i} cx={p.x} cy={p.y} r="3" fill={color}><title>{`${points[i].label}: ${formatValue(points[i].value,type,points[i].currencyCode)}`}</title></circle>)}{style.showValues&&points.length<=12?coords.map((p,i)=><text key={`t${i}`} x={p.x} y={Math.max(10,p.y-7)} textAnchor="middle" fontSize="11" fontWeight="600" fill="currentColor" className="text-slate-600">{compact(points[i].value,type)}</text>):null}</svg><div className="flex justify-between gap-2 text-[length:var(--text-xs)] text-slate-500"><span className="truncate">{points[0]?.label}</span><span className="truncate font-semibold text-slate-700">{formatValue(points.at(-1)?.value,type,points.at(-1)?.currencyCode)}</span><span className="truncate">{points.at(-1)?.label}</span></div></div>;
}
function DonutVisual({points,type,style,hole=true}) {
  if(!points.length)return <EmptyVisual/>;
  const total=points.reduce((s,p)=>s+Math.max(0,p.value),0)||1;let cursor=0;const palette=style.colors;const stops=points.slice(0,6).map((p,i)=>{const start=cursor;cursor+=Math.max(0,p.value)/total*360;return `${palette[i%palette.length]} ${start}deg ${cursor}deg`;});
  return <div className="flex items-center gap-5 pt-3"><div className="h-28 w-28 shrink-0 rounded-full" style={{background:`conic-gradient(${stops.join(',')})`}}>{hole?<div className="m-[22px] h-[68px] w-[68px] rounded-full bg-white" />:null}</div>{style.showLegend?<div className="min-w-0 flex-1 space-y-1.5">{points.slice(0,6).map((p,i)=><div key={`${p.label}-${i}`} className="flex items-center justify-between gap-2 text-xs"><span className="flex min-w-0 items-center gap-1.5"><span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{background:palette[i%palette.length]}}/><span className="truncate text-slate-600">{p.label}</span></span>{style.showValues?<span className="min-w-0 truncate font-semibold text-slate-800">{style.percent?`${(Math.max(0,p.value)/total*100).toFixed(1)}%`:formatValue(p.value,type,p.currencyCode)}</span>:null}</div>)}</div>:null}</div>;
}
function TableVisual({data,type}) {
  const rows=data?.kind==='table'?(data.rows||[]):pointsOf(data);
  if(!rows.length)return <EmptyVisual/>;
  const cols=Object.keys(rows[0]||{}).filter(k=>!['id'].includes(k)).slice(0,5);
  return <div className="mt-3 overflow-auto rounded-xl border border-slate-100"><table className="w-full text-left text-xs"><thead className="bg-slate-50 text-slate-500"><tr>{cols.map(c=><th key={c} className="px-3 py-2 font-medium">{c.replaceAll('_',' ')}</th>)}</tr></thead><tbody>{rows.slice(0,12).map((r,i)=><tr key={i} className="border-t border-slate-100">{cols.map(c=><td key={c} className="px-3 py-2 text-slate-700">{c==='value'?formatValue(r[c],type,r.currencyCode||r.currency_code):String(r[c]??'')}</td>)}</tr>)}</tbody></table></div>;
}
function EmptyVisual(){return <div className="flex h-24 items-center justify-center text-sm text-slate-400">No data for this selection</div>;}

// Shrinks a headline number so it fits the card (the card is a CSS size container), whatever the font or size setting.
function fitSize(text){const chars=Math.max(6,String(text||'').length);return `min(var(--text-3xl), calc(100cqi / ${(chars*0.64).toFixed(2)}))`;}

function Visual({visualization,result,style}) {
  const data=result?.data;const type=result?.metric?.type;const points=pointsOf(data);
  if(visualization==='kpi'||visualization==='trend'||visualization==='progress'||visualization==='exception') {
    if(data?.kind==='scalar') {
      const severe=visualization==='exception'&&asNumber(data.value)>0;const shown=formatValue(data.value,type,data.currencyCode);
      return <div className="min-w-0 pt-3"><div className={`truncate whitespace-nowrap text-3xl font-bold tracking-tight ${severe?'text-rose-600':'text-brand-deep'}`} style={{fontSize:fitSize(shown)}} title={shown}>{shown}</div><div className="mt-1 text-xs text-slate-500">Updated {new Date(result.generatedAt).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</div></div>;
    }
    return <BarVisual points={points} type={type} style={style}/>;
  }
  if(visualization==='line') return <LineVisual points={points} type={type} style={style}/>;
  if(visualization==='area') return <LineVisual points={points} type={type} style={style} area/>;
  if(visualization==='column') return <ColumnVisual points={points} type={type} style={style}/>;
  if(visualization==='donut') return <DonutVisual points={points} type={type} style={style}/>;
  if(visualization==='pie') return <DonutVisual points={points} type={type} style={style} hole={false}/>;
  if(visualization==='table'||visualization==='aging') return <TableVisual data={data} type={type}/>;
  return <BarVisual points={points} type={type} style={style}/>;
}

export function MetricWidget({widget,globalFilters={},interactive=true,className=''}) {
  const {http}=useApi();const api=useMemo(()=>makeDashboardApi(http),[http]);
  const groupBy=widget?.config_json?.groupBy ?? widget?.config?.groupBy ?? null;
  const q=useQuery({queryKey:['dashboard-metric',widget.metric_key||widget.metricKey,groupBy,globalFilters],queryFn:()=>api.metrics.execute({key:widget.metric_key||widget.metricKey,groupBy,filters:globalFilters}),staleTime:30_000,retry:1});
  const meta=q.data?.metric;
  const cfg=widget?.config_json||widget?.config||{};const titleScale=clampScale(cfg.titleScale);const valueScale=clampScale(cfg.valueScale);
  const charts=useDashboardCharts();const style={colors:paletteColors(cfg.palette||charts.palette||DEFAULT_PALETTE),showValues:cfg.showValues??charts.showValues??true,showLegend:cfg.showLegend??true,multi:Boolean(groupBy&&groupBy!=='month')};
  return <div className={`h-full min-w-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm ${className}`} style={{containerType:'inline-size'}}>
    <div className="flex items-start justify-between gap-3"><div className="min-w-0"><div className="truncate text-sm font-semibold text-slate-900" style={titleScale!==1?{fontSize:`calc(var(--text-sm) * ${titleScale})`}:undefined}>{widget.title||meta?.label||'Metric'}</div><div className="mt-0.5 line-clamp-1 text-xs text-slate-500">{meta?.description||widget.metric_key||widget.metricKey}</div></div>{interactive&&meta?.drilldown?<Link to={meta.drilldown} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-50 hover:text-brand-primary" title="Open source module"><ArrowUpRight className="h-4 w-4"/></Link>:<BarChart3 className="h-4 w-4 text-slate-300"/>}</div>
    <div className="dash-typography-widget" style={{'--widget-font-scale':String(valueScale)}}>{q.isLoading?<div className="flex h-28 items-center justify-center"><Loader2 className="h-5 w-5 animate-spin text-brand-primary"/></div>:q.isError?<div className="mt-4 flex min-h-24 items-center gap-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">{q.error?.response?.status===403?<LockKeyhole className="h-5 w-5 text-slate-400"/>:<AlertTriangle className="h-5 w-5 text-amber-500"/>}<span>{q.error?.response?.status===403?'Restricted metric':'Metric is temporarily unavailable.'}</span></div>:<Visual visualization={widget.visualization||widget.widget_type||'kpi'} result={q.data} style={style}/>}</div>
  </div>;
}
