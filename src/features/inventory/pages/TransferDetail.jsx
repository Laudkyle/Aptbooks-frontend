import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Send, CheckCircle2, Ban, BookCheck, XCircle } from 'lucide-react';

import { PERMISSIONS } from '../../../app/constants/permissions.js';
import { ROUTES } from '../../../app/constants/routes.js';
import { useApi } from '../../../shared/hooks/useApi.js';
import { usePermissions } from '../../../shared/hooks/usePermissions.js';
import { makeInventoryApi } from '../api/inventory.api.js';
import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { formatDateOrDash } from '../../../shared/utils/formatDate.js';
import { codeLabel, trimNumber } from '../../../shared/utils/labels.js';
import { ContentCard } from '../../../shared/components/layout/ContentCard.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { Badge } from '../../../shared/components/ui/Badge.jsx';
import { confirmAction } from '../../../shared/components/ui/confirmAction.jsx';
import { Table } from '../../../shared/components/ui/Table.jsx';
import { Textarea } from '../../../shared/components/ui/Textarea.jsx';
import { transferActions } from '../utils/stockTransaction.js';
import { useStockAction } from '../utils/useStockAction.js';

export default function TransferDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { http } = useApi();
  const { can } = usePermissions();
  const api = useMemo(() => makeInventoryApi(http), [http]);
  const [comment, setComment] = useState('');
  const { run, saving } = useStockAction([['inventory.transfer', id], ['inventory.transfers']]);
  const { data } = useQuery({ queryKey: ['inventory.transfer', id], queryFn: () => api.getTransfer(id), enabled: !!id });
  const { data: warehouses } = useQuery({ queryKey: ['inventory.warehouses'], queryFn: () => api.listWarehouses(), staleTime: 60_000 });

  const header = data?.header;
  if (!header) return null;
  const status = header.status ?? 'draft';
  const actions = transferActions(status, {
    manage: can(PERMISSIONS.inventoryTransfersManage),
    approve: can(PERMISSIONS.inventoryTransfersApprove),
    post: can(PERMISSIONS.inventoryTransfersPost)
  });
  const warehouseName = (warehouseId) => (Array.isArray(warehouses) ? warehouses : []).find((row) => row.id === warehouseId)?.name ?? '—';
  const cancel = async () => {
    if (await confirmAction('Cancel this transfer? It cannot be used again.', { confirmText: 'Cancel transfer', danger: true })) run(() => api.cancelTransfer(id), 'Transfer cancelled');
  };

  return (
    <>
      <PageHeader
        title={header.reference || 'Transfer Request'}
        subtitle={`Date: ${formatDateOrDash(header.request_date)}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button leftIcon={ArrowLeft} variant="ghost" onClick={() => nav(ROUTES.inventoryTransfers)}>Back</Button>
            {actions.submit ? <Button leftIcon={Send} disabled={saving} onClick={() => run(() => api.submitTransfer(id), 'Transfer submitted')}>Submit</Button> : null}
            {actions.approve ? <Button leftIcon={CheckCircle2} disabled={saving} onClick={() => run(() => api.approveTransfer(id), 'Transfer approved')}>Approve</Button> : null}
            {actions.post ? <Button leftIcon={BookCheck} disabled={saving} onClick={() => run(() => api.postTransfer(id), 'Transfer posted')}>Post</Button> : null}
            {actions.cancel ? <Button leftIcon={Ban} variant="danger" disabled={saving} onClick={cancel}>Cancel transfer</Button> : null}
          </div>
        }
      />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <ContentCard className="xl:col-span-1">
          <div className="space-y-2 text-sm">
            <div>Status</div>
            <Badge>{codeLabel(status)}</Badge>
            <div className="pt-2">From: {warehouseName(header.source_warehouse_id)}</div>
            <div>To: {warehouseName(header.dest_warehouse_id)}</div>
            <div>Memo: {header.memo || '—'}</div>
            {status === 'rejected' && header.rejection_reason ? <div>Reason for rejection: {header.rejection_reason}</div> : null}
          </div>
          {actions.approve ? (
            <div className="mt-4">
              <Textarea label="Reject comment" value={comment} onChange={(e) => setComment(e.target.value)} />
              <Button leftIcon={XCircle} className="mt-2" variant="secondary" disabled={saving} onClick={() => run(() => api.rejectTransfer(id, { comment }), 'Transfer rejected')}>Reject</Button>
            </div>
          ) : null}
        </ContentCard>
        <ContentCard className="xl:col-span-2">
          <div className="mb-2 text-sm font-semibold">Lines</div>
          <Table
            rows={data.lines ?? []}
            columns={[
              { header: 'Item', render: (line) => [line.sku, line.name].filter(Boolean).join(' — ') || '—' },
              { header: 'Qty', render: (line) => trimNumber(line.quantity) },
              { header: 'Notes', accessorKey: 'notes' }
            ]}
          />
        </ContentCard>
      </div>
    </>
  );
}
