import React, { useMemo, useState, useEffect } from 'react';
import { Modal } from '../../../shared/components/ui/Modal.jsx';
import { Input } from '../../../shared/components/ui/Input.jsx';
import { Select } from '../../../shared/components/ui/Select.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { X, Check } from 'lucide-react';

export function WidgetConfigModal({open,onClose,widget,metric,onSave}) {
  const [draft,setDraft]=useState(widget||{});
  useEffect(()=>{setDraft(widget||{});},[widget,open]);
  const visualOptions=useMemo(()=>(metric?.allowedVisualizations||[]).map(v=>({value:v,label:v.replaceAll('_',' ')})),[metric]);
  const groupOptions=useMemo(()=>[{value:'',label:'No grouping'},...(metric?.allowedGroupBy||[]).map(v=>({value:v,label:v.replaceAll('_',' ')}) )],[metric]);
  return <Modal open={open} onClose={onClose} title="Configure widget"><div className="space-y-4"><Input label="Title" value={draft.title||''} onChange={(e)=>setDraft(s=>({...s,title:e.target.value}))}/><Select label="Visualization" value={draft.visualization||metric?.defaultVisualization||'kpi'} onChange={(e)=>setDraft(s=>({...s,visualization:e.target.value}))} options={visualOptions}/><Select label="Group by" value={draft.config?.groupBy||''} onChange={(e)=>setDraft(s=>({...s,config:{...(s.config||{}),groupBy:e.target.value||null}}))} options={groupOptions}/><div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">Metric: <span className="font-semibold text-slate-800">{metric?.label||draft.metricKey}</span><br/>The data definition, security and accounting rules are controlled by AptBooks; this panel changes presentation only.</div><div className="flex justify-end gap-2"><Button leftIcon={X} variant="outline" onClick={onClose}>Cancel</Button><Button leftIcon={Check} onClick={()=>onSave?.(draft)}>Apply</Button></div></div></Modal>;
}
