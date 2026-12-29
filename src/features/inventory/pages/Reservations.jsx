import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { PackageCheck, Plus, Undo2 } from 'lucide-react';
import { PERMISSIONS } from '../../../app/constants/permissions.js';
import { usePermissions } from '../../../shared/hooks/usePermissions.js';
import { trimNumber } from '../../../shared/utils/labels.js';
import { useStockAction } from '../utils/useStockAction.js';
import { useApi } from '../../../shared/hooks/useApi.js';
import { makeInventoryApi } from '../api/inventory.api.js';
import { ROUTES } from '../../../app/constants/routes.js';
import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { ContentCard } from '../../../shared/components/layout/ContentCard.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { Table } from '../../../shared/components/ui/Table.jsx';

export default function Reservations(){
 const nav=useNavigate(); const { http }=useApi(); const api=useMemo(()=>makeInventoryApi(http),[http]);
 const { can }=usePermissions(); const { run, saving }=useStockAction([['inventory.reservations'],['inventory.availability']]);
 const { data }=useQuery({ queryKey:['inventory.reservations'], queryFn:()=>api.listReservations() });
 const rows = Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : data?.rows ?? [];
 return <><PageHeader title="Stock Reservations" subtitle="Reserve stock before issue, picking, or transfer." actions={<Button leftIcon={Plus} onClick={()=>nav(ROUTES.inventoryReservationsNew)}>New Reservation</Button>} />
 <ContentCard><Table rows={rows} columns={[
  { header:'Warehouse', accessorKey:'warehouse_code' },
  { header:'Item', accessorKey:'itemName' },
  { header:'Quantity', render:(r)=>trimNumber(r.qty_reserved) },
  { header:'Status', accessorKey:'status' },
  { header:'Reference', accessorKey:'reference' },
  { header:'', render:(r)=> r.status === 'active' && can(PERMISSIONS.inventoryReservationsManage) ? <div className="flex justify-end gap-1">
    <Button iconOnly leftIcon={PackageCheck} variant="ghost" size="sm" disabled={saving} onClick={()=>run(()=>api.fulfillReservation(r.id),'Reservation marked as used')}>Mark as used</Button>
    <Button iconOnly leftIcon={Undo2} variant="ghost" size="sm" disabled={saving} onClick={()=>run(()=>api.releaseReservation(r.id),'Stock released')}>Release stock</Button>
  </div> : null },
 ]} /></ContentCard></>;
}
