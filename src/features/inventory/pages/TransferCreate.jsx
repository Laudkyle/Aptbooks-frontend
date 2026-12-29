import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Save, Plus, Trash2 } from 'lucide-react';
import { ROUTES } from '../../../app/constants/routes.js';
import { useApi } from '../../../shared/hooks/useApi.js';
import { makeInventoryApi } from '../api/inventory.api.js';
import { makePeriodsApi } from '../../accounting/periods/api/periods.api.js';
import { useToast } from '../../../shared/components/ui/Toast.jsx';
import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { ContentCard } from '../../../shared/components/layout/ContentCard.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { Input } from '../../../shared/components/ui/Input.jsx';
import { Select } from '../../../shared/components/ui/Select.jsx';
import { Textarea } from '../../../shared/components/ui/Textarea.jsx';
import { Table } from '../../../shared/components/ui/Table.jsx';
import { InventoryWarehouseSelect, InventoryItemSelect } from '../components/InventoryMasterSelects.jsx';

export default function TransferCreate(){
 const nav=useNavigate(); const qc=useQueryClient(); const toast=useToast(); const { http }=useApi(); const api=useMemo(()=>makeInventoryApi(http),[http]); const periodsApi=useMemo(()=>makePeriodsApi(http), [http]);
 const [form,setForm]=useState({ periodId:'', requestDate:'', sourceWarehouseId:'', destWarehouseId:'', reference:'', memo:'', lines:[{ itemId:'', quantity:'', notes:'' }] });
 const { data: periods } = useQuery({ queryKey:['accounting.periods.transfer'], queryFn:()=> periodsApi.list({ status:'open', pageSize:100 }) });
 const { data: warehouses }=useQuery({ queryKey:['inventory.warehouses'], queryFn:()=>api.listWarehouses() });
 const periodRows = Array.isArray(periods?.items) ? periods.items : Array.isArray(periods) ? periods : periods?.rows ?? [];
 const whRows = Array.isArray(warehouses?.items) ? warehouses.items : Array.isArray(warehouses) ? warehouses : warehouses?.rows ?? [];
 const updateLine=(idx, patch)=> setForm(s=>({...s, lines:s.lines.map((line,i)=> i===idx ? {...line, ...patch} : line)}));
 const addLine=()=> setForm(s=>({...s, lines:[...s.lines,{ itemId:'', quantity:'', notes:'' }]}));
 const removeLine=(idx)=> setForm(s=>({...s, lines:s.lines.filter((_,i)=>i!==idx)}));
 async function onSubmit(e){ e.preventDefault(); try{ const created = await api.createTransfer({ ...form, memo: form.memo || null, reference: form.reference || null, lines: form.lines.map(l=>({ ...l, quantity:Number(l.quantity||0), notes:l.notes||null })) }); await qc.invalidateQueries({ queryKey:['inventory.transfers']}); toast.success('Transfer request created'); nav(created?.header?.id ? ROUTES.inventoryTransferDetail(created.header.id) : ROUTES.inventoryTransfers);} catch(err){ toast.error(err?.response?.data?.message || 'Failed to create transfer request'); } }
 return <><PageHeader title="New Transfer Request" subtitle="Create an internal stock transfer between warehouses." actions={<div className='flex gap-2'><Button leftIcon={ArrowLeft} variant='ghost' onClick={()=>nav(ROUTES.inventoryTransfers)}>Back</Button><Button leftIcon={Save} onClick={onSubmit}>Create</Button></div>} />
 <div className='grid grid-cols-1 gap-4'><ContentCard><form className='grid grid-cols-1 gap-4 md:grid-cols-2' onSubmit={onSubmit}>
 <Select label='Open Period' value={form.periodId} onChange={(e)=>setForm(s=>({...s, periodId:e.target.value}))} options={[{value:'',label:'Select period'}, ...periodRows.map(p=>({value:p.id,label:`${p.code || p.name || p.period_code || p.id}`}))]} required />
 <Input label='Request Date' type='date' value={form.requestDate} onChange={(e)=>setForm(s=>({...s, requestDate:e.target.value}))} required />
 <InventoryWarehouseSelect label='Source Warehouse' value={form.sourceWarehouseId} onChange={(e)=>setForm(s=>({...s, sourceWarehouseId:e.target.value}))} required />
 <InventoryWarehouseSelect label='Destination Warehouse' value={form.destWarehouseId} onChange={(e)=>setForm(s=>({...s, destWarehouseId:e.target.value}))} required />
 <Input label='Reference' value={form.reference} onChange={(e)=>setForm(s=>({...s, reference:e.target.value}))} />
 <Textarea className='md:col-span-2' label='Memo' value={form.memo} onChange={(e)=>setForm(s=>({...s, memo:e.target.value}))} />
 </form></ContentCard>
 <ContentCard><div className='mb-3 flex items-center justify-between'><div className='font-semibold text-sm'>Lines</div><Button leftIcon={Plus} variant='secondary' onClick={addLine}>Add line</Button></div>
 <Table rows={form.lines.map((l,idx)=>({...l,_idx:idx}))} columns={[
  { header:'Item', accessorKey:'itemId', cell:({row})=><div className='min-w-64'><InventoryItemSelect aria-label='Item' value={row.original.itemId} onChange={(e)=>updateLine(row.original._idx,{ itemId:e.target.value })} /></div> },
  { header:'Quantity', accessorKey:'quantity', cell:({row})=><input aria-label='Quantity' className='w-32 rounded-xl border px-3 py-2 text-sm' type='number' min='0' step='0.000001' value={row.original.quantity} onChange={(e)=>updateLine(row.original._idx,{ quantity:e.target.value })} /> },
  { header:'Notes', accessorKey:'notes', cell:({row})=><input aria-label='Line notes' className='w-full rounded-xl border px-3 py-2 text-sm' value={row.original.notes} onChange={(e)=>updateLine(row.original._idx,{ notes:e.target.value })} /> },
  { header:'', accessorKey:'_idx', cell:({row})=><Button iconOnly tooltip="Delete" variant='ghost' onClick={()=>removeLine(row.original._idx)} disabled={form.lines.length===1}><Trash2 className='h-4 w-4' /></Button> },
 ]} />
 </ContentCard></div></>;
}
