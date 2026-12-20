import React, { useEffect, useState } from 'react';
import { Modal } from '../../../shared/components/ui/Modal.jsx';
import { Input } from '../../../shared/components/ui/Input.jsx';
import { Select } from '../../../shared/components/ui/Select.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { X, Save } from 'lucide-react';

export function SaveTemplateModal({open,onClose,dashboard,onSave,loading=false}){
  const [form,setForm]=useState({name:'',description:'',scope:'private'});
  useEffect(()=>{if(open)setForm({name:dashboard?.name?`${dashboard.name} template`:'Reusable dashboard template',description:dashboard?.description||'',scope:'private'});},[open,dashboard]);
  return <Modal open={open} onClose={onClose} title="Save as reusable template"><div className="space-y-4"><Input label="Template name" value={form.name} onChange={e=>setForm(s=>({...s,name:e.target.value}))}/><Input label="Description" value={form.description} onChange={e=>setForm(s=>({...s,description:e.target.value}))}/><Select label="Availability" value={form.scope} onChange={e=>setForm(s=>({...s,scope:e.target.value}))} options={[{value:'private',label:'Private — only me'},{value:'organization',label:'Organization — reusable by colleagues'}]}/><div className="rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-600">The template stores the design, metric selections, default filters and layout only. It does not create placements or freeze live metric data.</div><div className="flex justify-end gap-2"><Button leftIcon={X} variant="outline" onClick={onClose}>Cancel</Button><Button leftIcon={Save} loading={loading} disabled={!form.name.trim()} onClick={()=>onSave?.(form)}>Save template</Button></div></div></Modal>;
}
