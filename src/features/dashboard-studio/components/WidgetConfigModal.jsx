import React, { useMemo, useState, useEffect } from 'react';
import { Modal } from '../../../shared/components/ui/Modal.jsx';
import { Input } from '../../../shared/components/ui/Input.jsx';
import { Select } from '../../../shared/components/ui/Select.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { X, Check } from 'lucide-react';
import { WIDGET_TEXT_SCALES, scaleOptions } from '../../../shared/styles/typography.js';
import { ChartStylePicker, ChartTypePicker } from '../../../shared/dashboard/ChartPickers.jsx';

const TEXT_SCALE_OPTIONS=scaleOptions(WIDGET_TEXT_SCALES);

export function WidgetConfigModal({open,onClose,widget,metric,onSave}) {
  const [draft,setDraft]=useState(widget||{});
  useEffect(()=>{setDraft(widget||{});},[widget,open]);
  const groupOptions=useMemo(()=>[{value:'',label:'No grouping'},...(metric?.allowedGroupBy||[]).map(v=>({value:v,label:v.replaceAll('_',' ')}) )],[metric]);
  return <Modal open={open} onClose={onClose} title="Configure widget"><div className="space-y-4"><Input label="Title" value={draft.title||''} onChange={(e)=>setDraft(s=>({...s,title:e.target.value}))}/><div><span className="mb-1.5 block text-sm font-medium text-slate-700">Chart type</span><ChartTypePicker options={metric?.allowedVisualizations||[]} value={draft.visualization||metric?.defaultVisualization||'kpi'} onChange={(v)=>setDraft(s=>({...s,visualization:v}))}/></div><Select label="Group by" value={draft.config?.groupBy||''} onChange={(e)=>setDraft(s=>({...s,config:{...(s.config||{}),groupBy:e.target.value||null}}))} options={groupOptions}/><div className="grid gap-3 sm:grid-cols-2"><Select label="Title size" value={String(draft.config?.titleScale||1)} onChange={(e)=>setDraft(s=>({...s,config:{...(s.config||{}),titleScale:Number(e.target.value)===1?undefined:Number(e.target.value)}}))} options={TEXT_SCALE_OPTIONS}/><Select label="Content size" value={String(draft.config?.valueScale||1)} onChange={(e)=>setDraft(s=>({...s,config:{...(s.config||{}),valueScale:Number(e.target.value)===1?undefined:Number(e.target.value)}}))} options={TEXT_SCALE_OPTIONS}/></div><div className="rounded-xl border border-slate-200 p-3"><div className="mb-2 text-sm font-medium text-slate-700">Chart style</div><ChartStylePicker allowInherit value={{palette:draft.config?.palette,showValues:draft.config?.showValues}} onChange={(v)=>setDraft(s=>({...s,config:{...(s.config||{}),palette:v.palette||undefined,showValues:v.showValues}}))}/></div><div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">Metric: <span className="font-semibold text-slate-800">{metric?.label||draft.metricKey}</span><br/>The data definition, security and accounting rules are controlled by AptBooks; this panel changes presentation only.</div><div className="flex justify-end gap-2"><Button leftIcon={X} variant="outline" onClick={onClose}>Cancel</Button><Button leftIcon={Check} onClick={()=>onSave?.(draft)}>Apply</Button></div></div></Modal>;
}
