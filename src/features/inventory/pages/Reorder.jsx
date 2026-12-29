import React, { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../../../app/constants/routes.js';
import { trimNumber } from '../../../shared/utils/labels.js';
import { useApi } from '../../../shared/hooks/useApi.js';
import { makeInventoryApi } from '../api/inventory.api.js';
import { useToast } from '../../../shared/components/ui/Toast.jsx';
import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { ContentCard } from '../../../shared/components/layout/ContentCard.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { Input } from '../../../shared/components/ui/Input.jsx';
import { Table } from '../../../shared/components/ui/Table.jsx';
import { InventoryWarehouseSelect, InventoryItemSelect } from '../components/InventoryMasterSelects.jsx';
import { Plus, Save } from 'lucide-react';

export default function Reorder(){
 const { http }=useApi(); const api=useMemo(()=>makeInventoryApi(http),[http]); const toast=useToast(); const nav=useNavigate(); const qc=useQueryClient();
 const [form,setForm]=useState({ warehouseId:'', itemId:'', reorderPoint:'', reorderQuantity:'', safetyStock:'', leadTimeDays:'', date:'' });
 const { data: settings } = useQuery({ queryKey:['inventory.reorder.settings'], queryFn:()=>api.listReorderSettings() });
 const { data: suggestions } = useQuery({ queryKey:['inventory.reorder.suggestions'], queryFn:()=>api.listReorderSuggestions() });
 const settingsRows = Array.isArray(settings?.items) ? settings.items : Array.isArray(settings) ? settings : settings?.rows ?? [];
 const suggestionRows = Array.isArray(suggestions?.items) ? suggestions.items : Array.isArray(suggestions) ? suggestions : suggestions?.rows ?? [];
 async function saveSetting(){ try{ await api.upsertReorderSetting({ ...form, reorderPoint:Number(form.reorderPoint||0), reorderQuantity:Number(form.reorderQuantity||0), safetyStock:Number(form.safetyStock||0), leadTimeDays:Number(form.leadTimeDays||0) }); await qc.invalidateQueries({ queryKey:['inventory.reorder.settings']}); await qc.invalidateQueries({ queryKey:['inventory.reorder.suggestions']}); toast.success('Reorder setting saved'); } catch(err){ toast.error(err?.response?.data?.message || 'Failed to save setting'); } }
 async function createReq(){ try{ const created = await api.createPurchaseRequisitionFromSuggestions({ date: form.date, lines: suggestionRows.map(s=>({ warehouseId: s.warehouseId || s.warehouse_id, itemId: s.itemId || s.item_id, recommendedQty: s.recommendedQty || s.recommended_qty, sku: s.sku, itemName: s.item_name })) }); toast.success('Purchase requisition created'); const requisitionId = created?.id ?? created?.documentId; if (requisitionId) nav(ROUTES.purchaseRequisitionDetail(requisitionId)); } catch(err){ toast.error(err?.response?.data?.message || 'Failed to create purchase requisition'); } }
 return <><PageHeader title='Reorder & Procurement Automation' subtitle='Maintain reorder levels and generate purchase requisitions from low-stock suggestions.' actions={<div className='flex gap-2'><Input aria-label='Requisition date' type='date' value={form.date} onChange={(e)=>setForm(s=>({...s, date:e.target.value}))} /><Button leftIcon={Plus} onClick={createReq}>Create purchase requisition</Button></div>} />
 <div className='grid grid-cols-1 gap-4 xl:grid-cols-3'><ContentCard className='xl:col-span-1'><div className='space-y-3'><InventoryWarehouseSelect label='Warehouse' value={form.warehouseId} onChange={(e)=>setForm(s=>({...s, warehouseId:e.target.value}))} /><InventoryItemSelect label='Item' value={form.itemId} onChange={(e)=>setForm(s=>({...s, itemId:e.target.value}))} /><Input label='Reorder point' type='number' value={form.reorderPoint} onChange={(e)=>setForm(s=>({...s, reorderPoint:e.target.value}))} /><Input label='Reorder quantity' type='number' value={form.reorderQuantity} onChange={(e)=>setForm(s=>({...s, reorderQuantity:e.target.value}))} /><Input label='Safety stock' type='number' value={form.safetyStock} onChange={(e)=>setForm(s=>({...s, safetyStock:e.target.value}))} /><Input label='Lead time (days)' type='number' value={form.leadTimeDays} onChange={(e)=>setForm(s=>({...s, leadTimeDays:e.target.value}))} /><Button leftIcon={Save} onClick={saveSetting}>Save setting</Button></div></ContentCard>
 <ContentCard className='xl:col-span-2'><div className='mb-2 text-sm font-semibold'>Reorder suggestions</div><Table rows={suggestionRows} columns={[{header:'Warehouse',accessorKey:'warehouse_code'},{header:'Item',accessorKey:'itemName'},{header:'On hand',render:(r)=>trimNumber(r.qty_on_hand)},{header:'Available',render:(r)=>trimNumber(r.qty_available)},{header:'Recommended',render:(r)=>trimNumber(r.recommended_qty)}]} /><div className='mt-6 mb-2 text-sm font-semibold'>Saved settings</div><Table rows={settingsRows} columns={[{header:'Warehouse',accessorKey:'warehouse_code'},{header:'Item',accessorKey:'itemName'},{header:'Reorder point',render:(r)=>trimNumber(r.reorder_point)},{header:'Qty',render:(r)=>trimNumber(r.reorder_quantity)},{header:'Safety stock',render:(r)=>trimNumber(r.safety_stock)}]} /></ContentCard></div></>;
}
