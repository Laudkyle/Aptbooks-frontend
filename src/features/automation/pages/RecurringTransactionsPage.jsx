import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarSync, PlayCircle, Plus, PowerOff, Power, X } from 'lucide-react';

import { useApi } from '../../../shared/hooks/useApi.js';
import { makeAutomationApi } from '../api/automation.api.js';
import { formatDate } from '../../../shared/utils/formatDate.js';
import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { ContentCard } from '../../../shared/components/layout/ContentCard.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { Input } from '../../../shared/components/ui/Input.jsx';
import { Select } from '../../../shared/components/ui/Select.jsx';
import { Textarea } from '../../../shared/components/ui/Textarea.jsx';
import { Modal } from '../../../shared/components/ui/Modal.jsx';
import { Badge } from '../../../shared/components/ui/Badge.jsx';
import { DataTable } from '../../../shared/components/data/DataTable.jsx';
import { FilterBar } from '../../../shared/components/data/FilterBar.jsx';
import { useToast } from '../../../shared/components/ui/Toast.jsx';
import { FitText } from '../../../shared/components/ui/FitText.jsx';

function rowsOf(d){ return Array.isArray(d?.items) ? d.items : Array.isArray(d?.data) ? d.data : Array.isArray(d) ? d : []; }

const FREQUENCY_OPTIONS = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'interval_days', label: 'Every set number of days' }
];

const POSTING_OPTIONS = [
  { value: 'draft', label: 'Create a draft for review' },
  { value: 'post', label: 'Post automatically' }
];

const EMPTY_FORM = { code:'', name:'', sourceJournalId:'', scheduleType:'monthly', intervalDays:'30', startDate:'', posting:'draft', description:'' };

function frequencyLabel(row) {
  if (row.schedule_type === 'interval_days') return `Every ${row.interval_days ?? 1} days`;
  return FREQUENCY_OPTIONS.find((o) => o.value === row.schedule_type)?.label ?? '—';
}

function toPayload(form) {
  return {
    code: form.code.trim(),
    name: form.name.trim(),
    description: form.description.trim() || undefined,
    sourceType: 'journal_id',
    sourceJournalId: form.sourceJournalId,
    scheduleType: form.scheduleType,
    ...(form.scheduleType === 'interval_days' ? { intervalDays: Number(form.intervalDays) } : {}),
    startDate: form.startDate,
    autoPost: form.posting === 'post'
  };
}

const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'enabled', label: 'Enabled' },
  { value: 'disabled', label: 'Disabled' }
];

export default function RecurringTransactionsPage() {
  const { http } = useApi();
  const api = useMemo(() => makeAutomationApi(http), [http]);
  const qc = useQueryClient();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);

  const q = useQuery({ queryKey:['automation.recurringTransactions'], queryFn: () => api.listRecurringTransactions() });
  const journalsQ = useQuery({ queryKey:['automation.recurringTransactions.journals'], queryFn: () => api.listPostedJournals(), enabled: open });
  const journalOptions = [{ value:'', label:'Select a posted journal' }, ...rowsOf(journalsQ.data).map((j) => ({ value:j.id, label:[j.entry_no ?? j.journal_no, j.memo].filter(Boolean).join(' · ') || j.id }))];
  const canCreate = form.code.trim() && form.name.trim() && form.sourceJournalId && form.startDate && (form.scheduleType !== 'interval_days' || Number(form.intervalDays) >= 1);
  const create = useMutation({ mutationFn:(payload)=>api.createRecurringTransaction(payload), onSuccess:()=>{ toast.success('Recurring transaction created'); setOpen(false); setForm(EMPTY_FORM); qc.invalidateQueries({ queryKey:['automation.recurringTransactions'] }); }, onError:(e)=> toast.error(e?.message) });
  const runNow = useMutation({ mutationFn:(id)=>api.runRecurringTransaction(id), onSuccess:()=>{ toast.success('Recurring transaction run triggered'); qc.invalidateQueries({ queryKey:['automation.recurringTransactions'] }); }, onError:(e)=> toast.error(e?.message) });
  const toggle = useMutation({ mutationFn:({id,isEnabled})=>api.toggleRecurringTransaction(id, { isEnabled }), onSuccess:()=>{ toast.success('Recurring transaction updated'); qc.invalidateQueries({ queryKey:['automation.recurringTransactions'] }); }, onError:(e)=> toast.error(e?.message) });

  const rows = rowsOf(q.data);
  const filteredRows = rows.filter((r) => statusFilter ? ((r.is_enabled ?? r.isEnabled) ? 'enabled' : 'disabled') === statusFilter : true);
  const enabledCount = rows.filter((r) => r.is_enabled ?? r.isEnabled).length;

  const weekAhead = new Date(Date.now() + 7 * 86400000);
  const dueSoonCount = rows.filter((r) => r.is_enabled && r.next_run_date && new Date(r.next_run_date) <= weekAhead).length;

  const columns = [
    { header: 'Code', render: (r) => <span className="font-medium text-slate-900">{r.code}</span> },
    { header: 'Name', render: (r) => r.name ?? '—' },
    { header: 'On run', render: (r) => (r.auto_post ? 'Posts the journal' : 'Creates a draft') },
    { header: 'Frequency', render: frequencyLabel },
    { header: 'Next run', render: (r) => formatDate(r.next_run_date) },
    { header: 'Status', render: (r) => <Badge tone={(r.is_enabled ?? r.isEnabled) ? 'success' : 'muted'}>{(r.is_enabled ?? r.isEnabled) ? 'enabled' : 'disabled'}</Badge> },
    {
      header: 'Actions',
      render: (r) => (
        <div className="flex flex-wrap justify-end gap-2">
          <Button iconOnly size="sm" variant="outline" leftIcon={PlayCircle} onClick={() => runNow.mutate(r.id)} loading={runNow.isPending}>Run now</Button>
          <Button iconOnly leftIcon={(r.is_enabled ?? r.isEnabled) ? PowerOff : Power} size="sm" onClick={() => toggle.mutate({ id:r.id, isEnabled: !(r.is_enabled ?? r.isEnabled) })}>{(r.is_enabled ?? r.isEnabled) ? 'Disable' : 'Enable'}</Button>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Recurring Transactions" subtitle="Manage scheduled accounting entries and operational repeats without manual re-entry." icon={CalendarSync} actions={<Button leftIcon={Plus} onClick={()=>setOpen(true)}>New recurring transaction</Button>} />
      <div className="grid gap-4 md:grid-cols-3">
        <ContentCard title="Total schedules"><FitText className="text-2xl font-semibold text-brand-deep" size="2xl">{rows.length}</FitText></ContentCard>
        <ContentCard title="Enabled"><FitText className="text-2xl font-semibold text-brand-deep" size="2xl">{enabledCount}</FitText></ContentCard>
        <ContentCard title="Due in 7 days"><div className="text-2xl font-semibold text-brand-deep">{dueSoonCount}</div></ContentCard>
      </div>
      <ContentCard>
        <FilterBar left={<Select label="Status" value={statusFilter} onChange={(e)=>setStatusFilter(e.target.value)} options={STATUS_FILTER_OPTIONS} />} right={<div className="text-xs text-slate-500">{filteredRows.length} records</div>} />
        <div className="mt-3">
          <DataTable columns={columns} rows={filteredRows} isLoading={q.isLoading} empty={{ title: 'No recurring transactions', description: 'Create a recurring schedule to automate repeat accounting work.' }} />
        </div>
      </ContentCard>
      <Modal open={open} title="Create recurring transaction" onClose={()=>setOpen(false)} footer={<div className="flex justify-end gap-2"><Button leftIcon={X} variant="ghost" onClick={()=>setOpen(false)}>Cancel</Button><Button leftIcon={Plus} loading={create.isPending} disabled={!canCreate} onClick={()=>create.mutate(toPayload(form))}>Create transaction</Button></div>}>
        <div className="grid gap-4 md:grid-cols-2">
          <Input label="Code" value={form.code} onChange={(e)=>setForm((s)=>({...s, code:e.target.value}))} />
          <Input label="Name" value={form.name} onChange={(e)=>setForm((s)=>({...s, name:e.target.value}))} />
          <Select className="md:col-span-2" label="Journal to repeat" value={form.sourceJournalId} onChange={(e)=>setForm((s)=>({...s, sourceJournalId:e.target.value}))} options={journalOptions} />
          <Select label="Frequency" value={form.scheduleType} onChange={(e)=>setForm((s)=>({...s, scheduleType:e.target.value}))} options={FREQUENCY_OPTIONS} />
          {form.scheduleType === 'interval_days' ? <Input label="Days between runs" type="number" min="1" value={form.intervalDays} onChange={(e)=>setForm((s)=>({...s, intervalDays:e.target.value}))} /> : null}
          <Select label="When it runs" value={form.posting} onChange={(e)=>setForm((s)=>({...s, posting:e.target.value}))} options={POSTING_OPTIONS} />
          <Input label="Start date" type="date" value={form.startDate} onChange={(e)=>setForm((s)=>({...s, startDate:e.target.value}))} />
          <Textarea className="md:col-span-2" label="Description" value={form.description} onChange={(e)=>setForm((s)=>({...s, description:e.target.value}))} placeholder="What this schedule is for" />
        </div>
      </Modal>
    </div>
  );
}
