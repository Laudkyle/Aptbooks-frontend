import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Landmark, Plus, XCircle, X, BadgeCheck } from 'lucide-react';

import { useApi } from '../../../shared/hooks/useApi.js';
import { qk } from '../../../shared/query/keys.js';
import { makePaymentPlansApi } from '../api/paymentPlans.api.js';
import { openAmountOf, useArEntityOptions } from '../hooks/useArEntityOptions.js';
import { useSourceInvoice } from '../hooks/useSourceInvoice.js';
import { ArEntitySelectFields } from '../components/ArEntitySelectFields.jsx';

import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { ContentCard } from '../../../shared/components/layout/ContentCard.jsx';
import { FilterBar } from '../../../shared/components/data/FilterBar.jsx';
import { DataTable } from '../../../shared/components/data/DataTable.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { Input } from '../../../shared/components/ui/Input.jsx';
import { Badge } from '../../../shared/components/ui/Badge.jsx';
import { Modal } from '../../../shared/components/ui/Modal.jsx';
import { Select } from '../../../shared/components/ui/Select.jsx';
import { useToast } from '../../../shared/components/ui/Toast.jsx';
import { ALL_OPTION } from '../../../shared/utils/options.js';
import { codeLabel } from '../../../shared/utils/labels.js';
import { formatDateOrDash } from '../../../shared/utils/formatDate.js';
import { formatMoney } from '../../../shared/utils/formatMoney.js';
import { usePagedList } from '../../../shared/paging/usePagedList.js';

const PLAN_STATUS_OPTIONS = [
  ALL_OPTION,
  { value: 'active', label: 'Active' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'completed', label: 'Completed' }
];

const FREQUENCY_OPTIONS = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'biweekly', label: 'Biweekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' }
];

const newDraft = () => ({ customerId: '', entityValue: '', totalAmount: '', startDate: new Date().toISOString().slice(0, 10), frequency: 'monthly', installmentCount: '6' });

export default function PaymentPlans() {
  const { http } = useApi();
  const api = useMemo(() => makePaymentPlansApi(http), [http]);
  const qc = useQueryClient();
  const toast = useToast();

  const [status, setStatus] = useState('');
  const [modal, setModal] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [draft, setDraft] = useState(newDraft);
  const [markPaidForm, setMarkPaidForm] = useState({ installmentId: '', settlementRef: '' });

  const qs = useMemo(() => (status ? { status } : {}), [status]);
  const { customerOptions, entityOptions, getEntityByValue, isLoading: optionsLoading } = useArEntityOptions({ action: 'payment_plan', customerId: draft.customerId, formOpen: modal === 'new' });
  const selectedEntity = useMemo(() => getEntityByValue(draft.entityValue), [getEntityByValue, draft.entityValue]);

  useSourceInvoice({
    isLoading: optionsLoading,
    getEntityByValue,
    onRecord: (record) => {
      setDraft({ ...newDraft(), customerId: record.partnerId, entityValue: record.value, totalAmount: openAmountOf(record) });
      setModal('new');
    },
    onMissing: () => toast.error('That invoice could not be loaded. Choose it from the list instead.')
  });

  const { rows, isLoading, pager } = usePagedList({ queryKey: qk.paymentPlans(qs), list: (client) => makePaymentPlansApi(client).list(qs) });
  const { data: detail } = useQuery({ queryKey: qk.paymentPlan(selectedId), queryFn: () => api.get(selectedId), enabled: !!selectedId });

  const createPlan = useMutation({
    mutationFn: (body) => api.create(body),
    onSuccess: () => {
      toast.success('Payment plan created');
      qc.invalidateQueries({ queryKey: qk.paymentPlans(qs) });
      setModal(null);
      setDraft(newDraft());
    },
    onError: (e) => toast.error(e?.message ?? 'Failed')
  });

  const cancelPlan = useMutation({
    mutationFn: (id) => api.cancel(id),
    onSuccess: () => {
      toast.success('Plan cancelled');
      qc.invalidateQueries({ queryKey: qk.paymentPlans(qs) });
    },
    onError: (e) => toast.error(e?.message ?? 'Failed')
  });

  const markPaid = useMutation({
    mutationFn: ({ id, installmentId, body }) => api.markInstallmentPaid(id, installmentId, body),
    onSuccess: (_, vars) => {
      toast.success('Installment marked paid');
      qc.invalidateQueries({ queryKey: qk.paymentPlan(vars.id) });
      setMarkPaidForm({ installmentId: '', settlementRef: '' });
    },
    onError: (e) => toast.error(e?.message ?? 'Failed')
  });

  const columns = useMemo(
    () => [
      {
        header: 'Plan',
        render: (r) => (
          <button className="text-left" onClick={() => { setSelectedId(r.id); setModal('detail'); }}>
            <div className="text-sm font-semibold text-slate-900">{r.document_no ?? 'Plan'}</div>
            <div className="mt-0.5 text-xs text-slate-500">{codeLabel(r.entity_type)} · {r.partner_name ?? 'Unknown partner'}</div>
          </button>
        )
      },
      { header: 'Total', render: (r) => <span className="text-sm text-slate-900">{formatMoney(r.total_amount, r.currency_code)}</span> },
      { header: 'Start', render: (r) => <span className="text-sm text-slate-700">{formatDateOrDash(r.start_date)}</span> },
      { header: 'Frequency', render: (r) => <span className="text-sm text-slate-700">{codeLabel(r.frequency)}</span> },
      { header: 'Status', render: (r) => <Badge tone={(r.status ?? 'active') === 'active' ? 'success' : 'muted'}>{codeLabel(r.status ?? 'active')}</Badge> },
      {
        header: '',
        render: (r) => (
          <div className="flex justify-end">
            <Button iconOnly size="sm" variant="outline" leftIcon={XCircle} disabled={(r.status ?? 'active') !== 'active'} loading={cancelPlan.isPending} onClick={() => cancelPlan.mutate(r.id)}>Cancel</Button>
          </div>
        )
      }
    ],
    [cancelPlan]
  );

  const submitCreate = () => {
    if (!selectedEntity) return toast.error('Select a source document');
    createPlan.mutate({
      entity_type: selectedEntity.type,
      entity_id: selectedEntity.id,
      partner_id: selectedEntity.partnerId || draft.customerId || undefined,
      total_amount: Number(draft.totalAmount || 0),
      start_date: draft.startDate,
      frequency: draft.frequency,
      installment_count: Number(draft.installmentCount || 0)
    });
  };

  const planDetail = detail?.data ?? null;
  const installments = planDetail?.installments ?? [];
  const installmentOptions = [
    { value: '', label: 'Select installment' },
    ...installments
      .filter((inst) => inst.status === 'due')
      .map((inst) => ({
        value: String(inst.id),
        label: `Installment due ${formatDateOrDash(inst.due_date)} · ${formatMoney(inst.amount, planDetail?.currency_code)}`,
      })),
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Payment Plans" subtitle="Structured installment schedules for AR/AP recovery." icon={Landmark} />

      <ContentCard>
        <FilterBar
          left={<Select label="Status" value={status} onChange={(e) => setStatus(e.target.value)} options={PLAN_STATUS_OPTIONS} />}
          right={<Button leftIcon={Plus} onClick={() => { setDraft(newDraft()); setModal('new'); }}>New plan</Button>}
        />

        <div className="mt-3">
          <DataTable columns={columns} rows={rows} pager={pager} loading={isLoading} empty={{ title: 'No payment plans', description: 'Create a plan to track installment recovery.' }} />
        </div>
      </ContentCard>

      <Modal
        open={modal === 'new'}
        onClose={() => setModal(null)}
        title="Create payment plan"
        footer={<div className="flex justify-end gap-2"><Button leftIcon={X} variant="ghost" onClick={() => setModal(null)}>Cancel</Button><Button leftIcon={Plus} loading={createPlan.isPending} onClick={submitCreate} disabled={!draft.entityValue || !draft.startDate || !draft.totalAmount || !draft.installmentCount}>Create plan</Button></div>}
      >
        <div className="grid gap-4 md:grid-cols-2">
          <ArEntitySelectFields
            customerId={draft.customerId}
            entityValue={draft.entityValue}
            customerOptions={customerOptions}
            entityOptions={entityOptions}
            onCustomerChange={(customerId) => setDraft((state) => ({ ...state, customerId, entityValue: '' }))}
            onEntityChange={(entityValue) => {
              const record = getEntityByValue(entityValue);
              setDraft((state) => ({ ...state, entityValue, customerId: record?.partnerId || state.customerId, totalAmount: openAmountOf(record) || state.totalAmount }));
            }}
          />
          <Input label="Total amount" type="number" min="0" step="0.01" value={draft.totalAmount} onChange={(e) => setDraft((s) => ({ ...s, totalAmount: e.target.value }))} />
          <Input label="Start date" type="date" value={draft.startDate} onChange={(e) => setDraft((s) => ({ ...s, startDate: e.target.value }))} />
          <Select label="Frequency" value={draft.frequency} onChange={(e) => setDraft((s) => ({ ...s, frequency: e.target.value }))} options={FREQUENCY_OPTIONS} />
          <Input label="Installment count" type="number" min="1" step="1" value={draft.installmentCount} onChange={(e) => setDraft((s) => ({ ...s, installmentCount: e.target.value }))} />
        </div>
      </Modal>

      <Modal open={modal === 'detail'} onClose={() => setModal(null)} title="Payment plan details">
        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <ContentCard title="Document"><div className="text-sm text-slate-700">{planDetail?.document_no ?? '—'}</div></ContentCard>
            <ContentCard title="Partner"><div className="text-sm text-slate-700">{planDetail?.partner_name ?? 'Linked partner'}</div></ContentCard>
            <ContentCard title="Total"><div className="text-sm text-slate-700">{planDetail ? formatMoney(planDetail.total_amount, planDetail.currency_code) : '—'}</div></ContentCard>
            <ContentCard title="Status"><Badge tone={(planDetail?.status ?? 'active') === 'active' ? 'success' : 'muted'}>{planDetail?.status ?? 'active'}</Badge></ContentCard>
          </div>

          <div className="rounded-2xl border border-border-subtle bg-white/70 p-4">
            <div className="mb-3 text-sm font-semibold text-slate-900">Installments</div>
            <div className="space-y-2">
              {installments.length ? installments.map((inst, index) => (
                <div key={inst.id ?? `${inst.installment_no}-${inst.due_date}`} className="flex items-center justify-between rounded-xl border border-border-subtle px-3 py-2 text-sm">
                  <div>
                    <div className="font-medium text-slate-900">Installment {index + 1}</div>
                    <div className="text-xs text-slate-500">Due {formatDateOrDash(inst.due_date)} · Amount {formatMoney(inst.amount, planDetail?.currency_code)}</div>
                  </div>
                  <Badge tone={(inst.status ?? '').toLowerCase() === 'paid' ? 'success' : 'muted'}>{inst.status ?? 'pending'}</Badge>
                </div>
              )) : <div className="text-sm text-slate-500">No installments.</div>}
            </div>
          </div>

          <div className="rounded-2xl border border-border-subtle bg-white/70 p-4">
            <div className="text-sm font-semibold text-slate-900">Mark installment paid</div>
            <div className="mt-3 grid gap-4 md:grid-cols-2">
              <Select
                label="Installment"
                value={markPaidForm.installmentId}
                onChange={(e) => setMarkPaidForm((s) => ({ ...s, installmentId: e.target.value }))}
                options={installmentOptions}
              />
              <Input label="Settlement reference" value={markPaidForm.settlementRef} onChange={(e) => setMarkPaidForm((s) => ({ ...s, settlementRef: e.target.value }))} placeholder="Bank ref / receipt ref" />
            </div>
            <div className="mt-4 flex justify-end">
              <Button leftIcon={BadgeCheck} loading={markPaid.isPending} onClick={() => {
                if (!selectedId || !markPaidForm.installmentId) return toast.error('Select an installment');
                markPaid.mutate({ id: selectedId, installmentId: markPaidForm.installmentId, body: { settlement_ref: markPaidForm.settlementRef.trim() || null } });
              }}>Mark paid</Button>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
