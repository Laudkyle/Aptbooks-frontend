import React, { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Plus, ReceiptText, RotateCcw, XCircle, Undo2, Banknote, PackageCheck } from 'lucide-react';
import { useApi } from '../../../shared/hooks/useApi.js';
import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { useToast } from '../../../shared/components/ui/Toast.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { makeCommerceApi } from '../api/commerce.api.js';
import { Badge, Field, Panel, SimpleTable, dateish, money } from './_commerceUi';
import { Select } from '../../../shared/components/ui/Select.jsx';
import { usePagedList } from '../../../shared/paging/usePagedList.js';

const inputClass = 'w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/15';
const btnClass = 'inline-flex items-center justify-center gap-2 rounded-xl bg-brand-primary px-3 py-2 text-sm font-medium text-white shadow-sm hover:bg-brand-deep disabled:opacity-50';
const softBtn = 'inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50';

function compact(body) { return Object.fromEntries(Object.entries(body).filter(([, v]) => v !== '' && v !== null && v !== undefined)); }

export default function CommerceReturns() {
  const { http } = useApi();
  const api = useMemo(() => makeCommerceApi(http), [http]);
  const qc = useQueryClient();
  const toast = useToast();
  const [tab, setTab] = useState('returns');
  const [returnForm, setReturnForm] = useState({ saleId: '', reason: '', disposition: 'restock' });
  const [refundForm, setRefundForm] = useState({ saleId: '', amount: '', reason: '' });

  const [saleSearch, setSaleSearch] = useState('');
  const { rows: sales } = usePagedList({
    queryKey: ['commerce.pos.sales', 'returns-refunds'],
    list: (client) => makeCommerceApi(client).pos.sales({}),
    search: saleSearch,
    pageSize: 100
  });
  const { rows: returns, pager: returnsPager } = usePagedList({ queryKey: ['commerce.returns'], list: (client) => makeCommerceApi(client).returns.list() });
  const { rows: refunds, pager: refundsPager } = usePagedList({ queryKey: ['commerce.refunds'], list: (client) => makeCommerceApi(client).refunds.list() });
  const returnSaleOptions = [
    { value: '', label: 'Select sale' },
    ...sales
      .filter((sale) => ['completed', 'posted', 'partially_returned'].includes(sale.status))
      .map((sale) => ({ value: sale.id, label: `${sale.saleNo} — ${dateish(sale.saleDate)} — ${money(sale.totalAmount)}` })),
  ];
  const refundSaleOptions = [
    { value: '', label: 'Select sale' },
    ...sales
      .filter((sale) => !['draft', 'voided', 'cancelled'].includes(sale.status))
      .map((sale) => ({ value: sale.id, label: `${sale.saleNo} — ${dateish(sale.saleDate)} — ${money(sale.totalAmount)}` })),
  ];

  const createReturn = useMutation({ mutationFn: () => api.returns.create(compact(returnForm)), onSuccess: () => { setReturnForm({ saleId: '', reason: '', disposition: 'restock' }); qc.invalidateQueries({ queryKey: ['commerce.returns'] }); toast.success?.('Return request created.'); }, onError: (e) => toast.error?.(e?.message || 'Return could not be created.') });
  const createRefund = useMutation({ mutationFn: () => api.refunds.create(compact(refundForm)), onSuccess: () => { setRefundForm({ saleId: '', amount: '', reason: '' }); qc.invalidateQueries({ queryKey: ['commerce.refunds'] }); toast.success?.('Refund request created.'); }, onError: (e) => toast.error?.(e?.message || 'Refund could not be created.') });
  const returnAction = useMutation({ mutationFn: ({ type, id }) => type === 'approve' ? api.returns.approve(id, {}) : type === 'reject' ? api.returns.reject(id, {}) : api.returns.receive(id, {}), onSuccess: () => { qc.invalidateQueries({ queryKey: ['commerce.returns'] }); toast.success?.('Return updated.'); }, onError: (e) => toast.error?.(e?.message || 'Return action failed.') });
  const refundAction = useMutation({ mutationFn: ({ type, id }) => type === 'approve' ? api.refunds.approve(id, {}) : api.refunds.post(id, {}), onSuccess: () => { qc.invalidateQueries({ queryKey: ['commerce.refunds'] }); toast.success?.('Refund updated.'); }, onError: (e) => toast.error?.(e?.message || 'Refund action failed.') });

  return (
    <div className="space-y-6">
      <PageHeader icon={RotateCcw} title="Returns & Refunds" subtitle="Manage after-sale returns, refund approvals, receiving and store-credit workflows." />
      <div className="flex gap-2"><Button variant={tab === 'returns' ? 'primary' : 'outline'} leftIcon={Undo2} onClick={() => setTab('returns')}>Returns</Button><Button variant={tab === 'refunds' ? 'primary' : 'outline'} leftIcon={Banknote} onClick={() => setTab('refunds')}>Refunds</Button></div>
      {tab === 'returns' ? (
        <div className="grid gap-4 xl:grid-cols-[0.8fr_1.4fr]">
          <Panel title="New return" subtitle="Choose the sale and say what happens to the goods." actions={<Button leftIcon={Plus} onClick={() => createReturn.mutate()}>Create</Button>}>
            <div className="space-y-3"><Select label="Original sale" onSearch={setSaleSearch} value={returnForm.saleId} onChange={(e) => setReturnForm((f) => ({ ...f, saleId: e.target.value }))}>{returnSaleOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</Select><Select label="What happens to the goods" value={returnForm.disposition} onChange={(e) => setReturnForm((f) => ({ ...f, disposition: e.target.value }))}><option value="restock">Restock</option><option value="damaged">Damaged</option><option value="discard">Discard</option><option value="supplier_return">Supplier return</option></Select><Field label="Reason"><textarea className={inputClass} value={returnForm.reason} onChange={(e) => setReturnForm((f) => ({ ...f, reason: e.target.value }))} /></Field></div>
          </Panel>
          <Panel title="Return queue"><SimpleTable rows={returns} pager={returnsPager} columns={[{ key: 'returnNo', label: 'Return', render: (r) => r.returnNo || '—' }, { key: 'saleNo', label: 'Sale' }, { key: 'status', label: 'Status', render: (r) => <Badge>{r.status}</Badge> }, { key: 'createdAt', label: 'Created', render: (r) => dateish(r.createdAt) }, { key: 'actions', label: 'Actions', render: (r) => <div className="flex flex-wrap gap-2">{['draft', 'submitted', 'pending'].includes(String(r.status)) ? <><Button iconOnly size="sm" variant="outline" leftIcon={CheckCircle2} onClick={() => returnAction.mutate({ type: 'approve', id: r.id })}>Approve</Button><Button iconOnly size="sm" variant="danger" leftIcon={XCircle} onClick={() => returnAction.mutate({ type: 'reject', id: r.id })}>Reject</Button></> : null}{String(r.status) === 'approved' ? <Button iconOnly size="sm" variant="primary" leftIcon={PackageCheck} onClick={() => returnAction.mutate({ type: 'receive', id: r.id })}>Receive</Button> : null}</div> }]} /></Panel>
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-[0.8fr_1.4fr]">
          <Panel title="New refund" subtitle="A refund is approved, then posted. The money goes out of the account the customer paid into." actions={<Button leftIcon={Plus} onClick={() => createRefund.mutate()}>Create</Button>}>
            <div className="space-y-3"><Select label="Original sale" onSearch={setSaleSearch} value={refundForm.saleId} onChange={(e) => setRefundForm((f) => ({ ...f, saleId: e.target.value }))}>{refundSaleOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</Select><Field label="Amount"><input className={inputClass} value={refundForm.amount} onChange={(e) => setRefundForm((f) => ({ ...f, amount: e.target.value }))} /></Field><Field label="Reason"><textarea className={inputClass} value={refundForm.reason} onChange={(e) => setRefundForm((f) => ({ ...f, reason: e.target.value }))} /></Field></div>
          </Panel>
          <Panel title="Refund queue"><SimpleTable rows={refunds} pager={refundsPager} columns={[{ key: 'refundNo', label: 'Refund', render: (r) => r.refundNo || '—' }, { key: 'saleNo', label: 'Sale' }, { key: 'amount', label: 'Amount', render: (r) => money(r.amount || r.refundAmount) }, { key: 'status', label: 'Status', render: (r) => <Badge>{r.status}</Badge> }, { key: 'actions', label: 'Actions', render: (r) => <div className="flex flex-wrap gap-2">{['draft', 'submitted', 'pending'].includes(String(r.status)) ? <Button iconOnly size="sm" variant="outline" leftIcon={CheckCircle2} onClick={() => refundAction.mutate({ type: 'approve', id: r.id })}>Approve</Button> : null}{String(r.status) === 'approved' ? <Button iconOnly size="sm" variant="primary" leftIcon={ReceiptText} onClick={() => refundAction.mutate({ type: 'post', id: r.id })}>Post</Button> : null}</div> }]} /></Panel>
        </div>
      )}
    </div>
  );
}
