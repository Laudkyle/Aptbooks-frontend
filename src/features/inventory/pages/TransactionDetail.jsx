import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, Send, SendHorizontal, RotateCcw, Ban, Save, X } from 'lucide-react';

import { PERMISSIONS } from '../../../app/constants/permissions.js';
import { useApi } from '../../../shared/hooks/useApi.js';
import { usePermissions } from '../../../shared/hooks/usePermissions.js';
import { makeInventoryApi } from '../api/inventory.api.js';

import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { ContentCard } from '../../../shared/components/layout/ContentCard.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { Badge } from '../../../shared/components/ui/Badge.jsx';
import { Table } from '../../../shared/components/ui/Table.jsx';
import { useToast } from '../../../shared/components/ui/Toast.jsx';
import { codeLabel } from '../../../shared/utils/labels.js';
import { formatDateOrDash } from '../../../shared/utils/formatDate.js';
import { stockTransactionActions, stockTransactionStatus } from '../utils/stockTransaction.js';
import { Textarea } from '../../../shared/components/ui/Textarea.jsx';

export default function TransactionDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const qc = useQueryClient();
  const { http } = useApi();
  const api = useMemo(() => makeInventoryApi(http), [http]);

  const toast = useToast();
  const { can } = usePermissions();

  const { data } = useQuery({
    queryKey: ['inventory.transaction', id],
    queryFn: async () => api.getTransaction(id),
    enabled: !!id
  });

  const txn = data?.txn;
  const lines = data?.lines ?? [];

  const [mode, setMode] = useState('view');// view | void
  const [voidReason, setVoidReason] = useState('');
  const [saving, setSaving] = useState(false);

  async function refresh() {
    await qc.invalidateQueries({ queryKey: ['inventory.transaction', id] });
    await qc.invalidateQueries({ queryKey: ['inventory.transactions'] });
  }

  async function run(action, message) {
    setSaving(true);
    try {
      await action();
      toast.success(message);
      setMode('view');
      await refresh();
    } catch (error) {
      toast.error(error?.response?.data?.message ?? error?.message ?? 'The transaction was not changed.');
    } finally {
      setSaving(false);
    }
  }

  function onVoidSubmit(e) {
    e.preventDefault();
    return run(() => api.voidTransaction(id, { reason: voidReason || null }), 'Transaction voided.');
  }

  if (!txn) return null;

  const status = stockTransactionStatus(txn);
  const actions = stockTransactionActions(txn, {
    manage: can(PERMISSIONS.inventoryTransactionsManage),
    approve: can(PERMISSIONS.inventoryTransactionsApprove),
    post: can(PERMISSIONS.inventoryTransactionsPost)
  });

  if (mode === 'void') {
    return (
      <>
        <PageHeader
          title="Void Transaction"
          subtitle="Provide an optional reason, then submit."
          actions={
            <div className="flex items-center gap-2">
              <Button leftIcon={ArrowLeft} variant="ghost" onClick={() => setMode('view')}>
                Back
              </Button>
              <Button leftIcon={Save} onClick={onVoidSubmit} disabled={saving}>
                Void
              </Button>
            </div>
          }
        />
        <ContentCard>
          <form className="grid grid-cols-1 gap-4" onSubmit={onVoidSubmit}>
            <Textarea label="Reason (optional)" value={voidReason} onChange={(e) => setVoidReason(e.target.value)} />
            <div className="flex justify-end gap-2">
              <Button leftIcon={X} type="button" variant="ghost" onClick={() => setMode('view')}>
                Cancel
              </Button>
              <Button leftIcon={Ban} type="submit" disabled={saving}>
                Void transaction
              </Button>
            </div>
          </form>
        </ContentCard>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title={`Transaction ${txn.reference ?? ''}`.trim() || 'Inventory Transaction'}
        subtitle={`Type: ${codeLabel(txn.txn_type)} • Date: ${formatDateOrDash(txn.txn_date)}`}
        actions={
          <div className="flex items-center gap-2">
            <Button leftIcon={ArrowLeft} variant="ghost" onClick={() => nav(-1)}>
              Back
            </Button>
            {actions.submit ? (
              <Button leftIcon={SendHorizontal} variant="primary" onClick={() => run(() => api.submitTransaction(id), 'Transaction submitted.')} disabled={saving}>
                Submit for approval
              </Button>
            ) : null}
            {actions.approve ? (
              <Button leftIcon={CheckCircle2} variant="primary" onClick={() => run(() => api.approveTransaction(id), 'Transaction approved.')} disabled={saving}>
                Approve
              </Button>
            ) : null}
            {actions.post ? (
              <Button leftIcon={Send} variant="primary" onClick={() => run(() => api.postTransaction(id), 'Transaction posted.')} disabled={saving}>
                Post
              </Button>
            ) : null}
            {actions.reverse ? (
              <Button leftIcon={RotateCcw} variant="secondary" onClick={() => run(() => api.reverseTransaction(id), 'Transaction reversed.')} disabled={saving}>
                Reverse
              </Button>
            ) : null}
            {actions.void ? (
              <Button leftIcon={Ban} variant="danger" onClick={() => setMode('void')} disabled={saving}>
                Void
              </Button>
            ) : null}
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <ContentCard className="xl:col-span-1">
          <div className="grid gap-2">
            <div className="text-sm text-muted-foreground">Status</div>
            <div><Badge>{codeLabel(status)}</Badge></div>
            <div className="text-sm text-muted-foreground mt-3">Memo</div>
            <div className="text-sm">{txn.memo ?? '—'}</div>
          </div>
        </ContentCard>

        <ContentCard className="xl:col-span-2">
          <div className="text-sm font-semibold mb-2">Lines</div>
          <Table
            columns={[
              { header: 'Item', render: (line) => [line.sku, line.name].filter(Boolean).join(' ') || '—' },
              { header: 'Qty', accessorKey: 'quantity' },
              { header: 'Unit cost', accessorKey: 'unitCost' },
              { header: 'Direction', render: (line) => codeLabel(line.direction) }
            ]}
            rows={lines}
          />
        </ContentCard>
      </div>
    </>
  );
}
