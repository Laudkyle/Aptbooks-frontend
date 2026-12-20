import React, { useEffect, useMemo, useState } from 'react';
import { Modal } from '../../../shared/components/ui/Modal.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { Select } from '../../../shared/components/ui/Select.jsx';
import { X, Save } from 'lucide-react';

export const DASHBOARD_LOCATIONS=[
  ['home','Application Home'],['accounting','Accounting'],['receivables','Receivables'],['payables','Payables'],['banking','Banking'],['treasury','Treasury'],['inventory','Inventory'],['assets','Fixed Assets'],['tax','Tax'],['commerce','Commerce'],['hr','HR'],['planning','Planning'],['compliance','Compliance'],['reporting','Reporting']
].map(([value,label])=>({value,label}));

export function DashboardPlacementPanel({open,onClose,placements=[],onSave,loading=false}) {
  const [draft,setDraft]=useState([]);
  const [scope,setScope]=useState('user');
  useEffect(()=>{setDraft((placements||[]).map(p=>({locationKey:p.location_key||p.locationKey,scope:p.placement_scope||p.scope||'user',isDefault:Boolean(p.is_default??p.isDefault),sortOrder:p.sort_order??p.sortOrder??0})));},[placements,open]);
  const selected=useMemo(()=>new Set(draft.filter(p=>p.scope===scope).map(p=>p.locationKey)),[draft,scope]);
  function toggle(locationKey){setDraft(s=>selected.has(locationKey)?s.filter(p=>!(p.scope===scope&&p.locationKey===locationKey)):[...s,{locationKey,scope,sortOrder:0,isDefault:false}]);}
  return <Modal open={open} onClose={onClose} title="Display dashboard"><div className="space-y-4"><div className="grid gap-3 rounded-xl bg-slate-50 p-3 sm:grid-cols-[12rem_1fr]"><Select label="Placement scope" value={scope} onChange={(e)=>setScope(e.target.value)} options={[{value:'user',label:'My workspace'},{value:'organization',label:'Organization default'}]}/><div className="text-xs leading-5 text-slate-600 self-end pb-2">Personal placements affect only you. Organization placements make this dashboard available at the selected module home for authorized users.</div></div><div className="grid gap-2 sm:grid-cols-2">{DASHBOARD_LOCATIONS.map(loc=><label key={loc.value} className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-3 transition ${selected.has(loc.value)?'border-brand-primary/40 bg-brand-primary/5':'border-slate-200 bg-white hover:bg-slate-50'}`}><input type="checkbox" checked={selected.has(loc.value)} onChange={()=>toggle(loc.value)} className="h-4 w-4 rounded border-slate-300"/><span className="text-sm font-medium text-slate-800">{loc.label}</span></label>)}</div><div className="flex justify-end gap-2"><Button leftIcon={X} variant="outline" onClick={onClose}>Cancel</Button><Button leftIcon={Save} loading={loading} onClick={()=>onSave?.(draft)}>Save placements</Button></div></div></Modal>;
}
