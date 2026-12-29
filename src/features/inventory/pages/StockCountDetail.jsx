import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Save, CheckCircle2, Send, Plus, X, BookCheck } from 'lucide-react';

import { PERMISSIONS } from '../../../app/constants/permissions.js';
import { ROUTES } from '../../../app/constants/routes.js';
import { useApi } from '../../../shared/hooks/useApi.js';
import { usePermissions } from '../../../shared/hooks/usePermissions.js';
import { formatDateOrDash } from '../../../shared/utils/formatDate.js';
import { codeLabel, trimNumber } from '../../../shared/utils/labels.js';
import { stockCountActions } from '../utils/stockTransaction.js';
import { useStockAction } from '../utils/useStockAction.js';
import { makeInventoryApi } from '../api/inventory.api.js';
import { makePeriodsApi } from '../../accounting/periods/api/periods.api.js';
import { toOptions, NONE_OPTION } from '../../../shared/utils/options.js';

import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { ContentCard } from '../../../shared/components/layout/ContentCard.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { Badge } from '../../../shared/components/ui/Badge.jsx';
import { Table } from '../../../shared/components/ui/Table.jsx';
import { Select } from '../../../shared/components/ui/Select.jsx';
import { Input } from '../../../shared/components/ui/Input.jsx';
import { Textarea } from '../../../shared/components/ui/Textarea.jsx';

export default function StockCountDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { http } = useApi();
  const api = useMemo(() => makeInventoryApi(http), [http]);
  const periodsApi = useMemo(() => makePeriodsApi(http), [http]);

  const { data: sc } = useQuery({
    queryKey: ['inventory.stockCount', id],
    queryFn: async () => api.getStockCount(id),
    enabled: !!id
  });

  const { data: itemsRaw } = useQuery({
    queryKey: ['inventory.items'],
    queryFn: async () => api.listItems(),
    staleTime: 60_000
  });

  const { data: periodsRaw } = useQuery({
    queryKey: ['accounting.periods.list'],
    queryFn: async () => periodsApi.list(),
    staleTime: 60_000
  });

  const itemOptions = useMemo(() => [NONE_OPTION, ...toOptions(itemsRaw, { valueKey: 'id', label: (i) => `${i.sku ?? ''} ${i.name ?? ''}`.trim() || i.id })], [itemsRaw]);
  const periodOptions = useMemo(() => [NONE_OPTION, ...toOptions(periodsRaw, { valueKey: 'id', label: (p) => p.code ?? p.name })], [periodsRaw]);

  const [mode, setMode] = useState('view');// view | lines | post
  const { run, saving } = useStockAction([['inventory.stockCount', id], ['inventory.stockCounts']]);
  const { can } = usePermissions();

  const [linesForm, setLinesForm] = useState([{ itemId: '', countedQty: '', unitCost: '' }]);

  const [postForm, setPostForm] = useState({ periodId: '', txnDate: '', reference: '', memo: '' });

  const submit = () => run(() => api.submitStockCount(id), 'Stock count submitted');
  const approve = () => run(() => api.approveStockCount(id), 'Stock count approved');

  // A second visit starts from the lines saved before, so none has to be typed again.
  function openLines() {
    if (sc.lines?.length) {
      setLinesForm(sc.lines.map((line) => ({ itemId: line.item_id, countedQty: trimNumber(line.counted_qty, ''), unitCost: trimNumber(line.unit_cost, '') })));
    }
    setMode('lines');
  }

  async function saveLines(e) {
    e.preventDefault();
    const lines = linesForm.map((line) => ({ itemId: line.itemId, countedQty: Number(line.countedQty), unitCost: line.unitCost === '' ? null : Number(line.unitCost) }));
    if (await run(() => api.upsertStockCountLines(id, { lines }), 'Count saved')) setMode('view');
  }

  async function postAdjustments(e) {
    e.preventDefault();
    const payload = { periodId: postForm.periodId, txnDate: postForm.txnDate, reference: postForm.reference || null, memo: postForm.memo || null };
    if (await run(() => api.postStockCount(id, payload), 'Stock count posted')) setMode('view');
  }

  if (!sc) return null;
  const actions = stockCountActions(sc.status ?? 'draft', {
    manage: can(PERMISSIONS.inventoryTransactionsManage),
    approve: can(PERMISSIONS.inventoryTransactionsApprove),
    post: can(PERMISSIONS.inventoryTransactionsPost)
  });

  if (mode === 'lines') {
    return (
      <>
        <PageHeader
          title="Record Count Lines"
          subtitle="Add or update counted quantities."
          actions={
            <div className="flex items-center gap-2">
              <Button leftIcon={ArrowLeft} variant="ghost" onClick={() => setMode('view')}>
                Back
              </Button>
              <Button leftIcon={Save} onClick={saveLines} disabled={saving}>
                Save
              </Button>
            </div>
          }
        />
        <ContentCard>
          <form className="grid grid-cols-1 gap-3" onSubmit={saveLines}>
            {linesForm.map((l, idx) => (
              <div key={idx} className="grid grid-cols-1 gap-3 md:grid-cols-3 border rounded-lg p-3">
                <Select
                  label="Item"
                  value={l.itemId}
                  onChange={(e) => setLinesForm((s) => s.map((x, i) => (i === idx ? { ...x, itemId: e.target.value } : x)))}
                  options={itemOptions}
                  required
                />
                <Input
                  label="Counted qty"
                  type="number"
                  step="0.01"
                  value={l.countedQty}
                  onChange={(e) => setLinesForm((s) => s.map((x, i) => (i === idx ? { ...x, countedQty: e.target.value } : x)))}
                  required
                />
                <Input
                  label="Unit cost (optional)"
                  type="number"
                  step="0.01"
                  value={l.unitCost}
                  onChange={(e) => setLinesForm((s) => s.map((x, i) => (i === idx ? { ...x, unitCost: e.target.value } : x)))}
                />
              </div>
            ))}
            <div className="flex justify-end gap-2 pt-2">
              <Button leftIcon={Plus} type="button" variant="secondary" onClick={() => setLinesForm((s) => [...s, { itemId: '', countedQty: '', unitCost: '' }])}>
                Add line
              </Button>
              <Button leftIcon={Save} type="submit" disabled={saving}>Save lines</Button>
            </div>
          </form>
        </ContentCard>
      </>
    );
  }

  if (mode === 'post') {
    return (
      <>
        <PageHeader
          title="Post Stock Count Adjustments"
          subtitle="Create adjustment transactions for variances."
          actions={
            <div className="flex items-center gap-2">
              <Button leftIcon={ArrowLeft} variant="ghost" onClick={() => setMode('view')}>
                Back
              </Button>
              <Button leftIcon={Send} onClick={postAdjustments} disabled={saving}>
                Post
              </Button>
            </div>
          }
        />
        <ContentCard>
          <form className="grid grid-cols-1 gap-4 md:grid-cols-2" onSubmit={postAdjustments}>
            <Select label="Period" value={postForm.periodId} onChange={(e) => setPostForm((s) => ({ ...s, periodId: e.target.value }))} options={periodOptions} required />
            <Input label="Transaction date" type="date" value={postForm.txnDate} onChange={(e) => setPostForm((s) => ({ ...s, txnDate: e.target.value }))} required />
            <Input label="Reference (optional)" value={postForm.reference} onChange={(e) => setPostForm((s) => ({ ...s, reference: e.target.value }))} />
            <Textarea label="Memo (optional)" value={postForm.memo} onChange={(e) => setPostForm((s) => ({ ...s, memo: e.target.value }))} />

            <div className="md:col-span-2 flex justify-end gap-2 pt-2">
              <Button leftIcon={X} type="button" variant="ghost" onClick={() => setMode('view')}>Cancel</Button>
              <Button leftIcon={BookCheck} type="submit" disabled={saving}>Post adjustments</Button>
            </div>
          </form>
        </ContentCard>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Stock Count"
        subtitle={`${sc.warehouse_name ?? 'Warehouse'} · ${formatDateOrDash(sc.count_date)}`}
        actions={
          <div className="flex items-center gap-2">
            <Button leftIcon={ArrowLeft} variant="ghost" onClick={() => nav(ROUTES.inventoryStockCounts)}>
              Back
            </Button>
            {actions.record ? <Button leftIcon={Save} variant="secondary" onClick={openLines} disabled={saving}>Record lines</Button> : null}
            {actions.submit ? <Button leftIcon={CheckCircle2} variant="secondary" onClick={submit} disabled={saving}>Submit</Button> : null}
            {actions.approve ? <Button leftIcon={CheckCircle2} variant="secondary" onClick={approve} disabled={saving}>Approve</Button> : null}
            {actions.post ? <Button leftIcon={Send} onClick={() => setMode('post')} disabled={saving}>Post</Button> : null}
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <ContentCard className="xl:col-span-1">
          <div className="grid gap-2">
            <div className="text-sm text-muted-foreground">Status</div>
            <Badge>{codeLabel(sc.status ?? 'draft')}</Badge>
            <div className="text-sm text-muted-foreground mt-3">Reference</div>
            <div className="text-sm">{sc.reference ?? '—'}</div>
            <div className="text-sm text-muted-foreground mt-3">Memo</div>
            <div className="text-sm">{sc.memo ?? '—'}</div>
          </div>
        </ContentCard>

        <ContentCard className="xl:col-span-2">
          <div className="text-sm font-semibold mb-2">Lines</div>
          <Table
            columns={[
              { header: 'Item', render: (line) => [line.sku, line.name].filter(Boolean).join(' ') || line.itemName || '—' },
              { header: 'Counted', render: (line) => trimNumber(line.counted_qty) },
              { header: 'Unit cost', render: (line) => trimNumber(line.unit_cost) }
            ]}
            rows={sc.lines ?? []}
          />
        </ContentCard>
      </div>
    </>
  );
}
