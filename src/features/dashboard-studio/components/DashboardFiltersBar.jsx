import React from 'react';
import { CalendarRange } from 'lucide-react';
import { Select } from '../../../shared/components/ui/Select.jsx';
import { Input } from '../../../shared/components/ui/Input.jsx';
import { DASHBOARD_FILTER_PRESETS } from '../../../shared/dashboard/dashboardFilters.js';

export function DashboardFiltersBar({value={},onChange,compact=false}){
  const custom=Boolean(value.fromDate||value.toDate);
  return <div className={`flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white ${compact?'p-2':'p-3'} shadow-sm`}><div className="flex items-center gap-2 self-center text-sm font-medium text-slate-700"><CalendarRange className="h-4 w-4 text-brand-primary"/>Filters</div><div className="min-w-44"><Select label={compact?null:'Period'} value={custom?'custom':value.preset||'this_month'} onChange={(e)=>{const preset=e.target.value;if(preset==='custom')onChange?.({...value,preset:null});else onChange?.({preset,fromDate:null,toDate:null});}} options={[...DASHBOARD_FILTER_PRESETS,{value:'custom',label:'Custom dates'}]}/></div>{(custom||!value.preset)?<><div className="w-40"><Input type="date" label={compact?null:'From'} value={value.fromDate||''} onChange={(e)=>onChange?.({...value,preset:null,fromDate:e.target.value})}/></div><div className="w-40"><Input type="date" label={compact?null:'To'} value={value.toDate||''} onChange={(e)=>onChange?.({...value,preset:null,toDate:e.target.value})}/></div></>:null}</div>;
}
