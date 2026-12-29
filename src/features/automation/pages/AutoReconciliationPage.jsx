import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, RefreshCw, Play, X } from 'lucide-react';

import { useApi } from '../../../shared/hooks/useApi.js';
import { statusLabel, trimNumber } from '../../../shared/utils/labels.js';
import { formatDate } from '../../../shared/utils/formatDate.js';
import { makeAutomationApi } from '../api/automation.api.js';
import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { ContentCard } from '../../../shared/components/layout/ContentCard.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { Input } from '../../../shared/components/ui/Input.jsx';
import { Select } from '../../../shared/components/ui/Select.jsx';
import { BankAccountSelect } from '../../../shared/components/forms/BankAccountSelect.jsx';
import { Modal } from '../../../shared/components/ui/Modal.jsx';
import { Badge } from '../../../shared/components/ui/Badge.jsx';
import { DataTable } from '../../../shared/components/data/DataTable.jsx';
import { useToast } from '../../../shared/components/ui/Toast.jsx';

const EMPTY_FORM = { name:'', bankAccountId:'', minConfidenceScore:'0.90' };

function rowsOf(d){ return Array.isArray(d?.items) ? d.items : Array.isArray(d?.data) ? d.data : Array.isArray(d) ? d : []; }

export default function AutoReconciliationPage() {
  const { http } = useApi();
  const api = useMemo(() => makeAutomationApi(http), [http]);
  const qc = useQueryClient();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const profilesQ = useQuery({ queryKey:['automation.autoReconciliation.profiles'], queryFn:()=>api.listAutoReconciliationProfiles() });
  const runsQ = useQuery({ queryKey:['automation.autoReconciliation.runs'], queryFn:()=>api.listAutoReconciliationRuns(), staleTime: 5_000 });
  const create = useMutation({ mutationFn:(payload)=>api.createAutoReconciliationProfile(payload), onSuccess:()=>{ toast.success('Profile created'); setOpen(false); setForm(EMPTY_FORM); qc.invalidateQueries({ queryKey:['automation.autoReconciliation.profiles'] }); }, onError:(e)=>toast.error(e?.message) });
  const run = useMutation({ mutationFn:(payload)=>api.runAutoReconciliation(payload), onSuccess:(res)=>{ const d = res?.data ?? {}; toast.success(`Ran ${d.processed ?? 0} profile(s)${d.failed ? `, ${d.failed} failed` : ''}`); qc.invalidateQueries({ queryKey:['automation.autoReconciliation.runs'] }); }, onError:(e)=>toast.error(e?.message) });

  const profiles = rowsOf(profilesQ.data);
  const runs = rowsOf(runsQ.data);

  const columns = [
    { header: 'Name', render: (p) => <span className="font-medium text-slate-900">{p.name ?? '—'}</span> },
    { header: 'Bank account', render: (p) => [p.bank_account_code, p.bank_account_name].filter(Boolean).join(' · ') || '—' },
    { header: 'Min. score', render: (p) => trimNumber(p.min_confidence_score) },
    { header: 'Enabled', render: (p) => <Badge tone={p.is_enabled ? 'success' : 'warning'}>{p.is_enabled ? 'Yes' : 'No'}</Badge> },
    { header: 'Actions', render: (p) => <div className="flex justify-end"><Button iconOnly leftIcon={Play} size="sm" onClick={()=>run.mutate({ profileId: p.id })}>Run</Button></div> }
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Auto Reconciliation" subtitle="Run matching suggestions against bank activity using configurable confidence thresholds." actions={<div className="flex gap-2"><Button leftIcon={Play} variant="outline" onClick={()=>run.mutate({})}>Run all</Button><Button leftIcon={Plus} onClick={()=>setOpen(true)}>New profile</Button></div>} />
      <div className="grid gap-4 xl:grid-cols-2">
        <ContentCard title="Profiles"><DataTable columns={columns} rows={profiles} isLoading={profilesQ.isLoading} empty={{ title: 'No profiles configured', description: 'Create a profile to scope and score reconciliation suggestions.' }} /></ContentCard>
        <ContentCard title="Recent runs" actions={<Button variant="outline" leftIcon={RefreshCw} onClick={()=>runsQ.refetch()}>Refresh</Button>}>
          <div className="space-y-3">{runs.map((r)=><div key={r.id} className="rounded-2xl border border-border-subtle p-4"><div className="flex items-center justify-between"><div className="font-medium text-slate-900">{r.profile_name ?? 'Run'}</div><Badge tone={r.status === 'completed' ? 'success' : r.status === 'failed' ? 'danger' : 'warning'}>{statusLabel(r.status ?? 'pending')}</Badge></div><div className="mt-2 text-sm text-slate-600">{r.run_date ? `${formatDate(String(r.run_date).slice(0,10))} · ` : ''}Bank lines checked: {r.summary_json?.candidateLines ?? 0} · Suggestions: {r.summary_json?.suggestionsStored ?? 0}</div></div>)}{!runs.length && <div className="rounded-2xl border border-dashed border-border-subtle p-8 text-center text-sm text-slate-500">No auto-reconciliation runs yet.</div>}</div>
        </ContentCard>
      </div>
      <Modal open={open} title="Create auto reconciliation profile" onClose={()=>setOpen(false)} footer={<div className="flex justify-end gap-2"><Button leftIcon={X} variant="ghost" onClick={()=>setOpen(false)}>Cancel</Button><Button leftIcon={Plus} loading={create.isPending} disabled={!form.name || !form.bankAccountId} onClick={()=>create.mutate({ name: form.name, bankAccountId: form.bankAccountId, minConfidenceScore: Number(form.minConfidenceScore || 0.9) })}>Create profile</Button></div>}>
        <div className="grid gap-4 md:grid-cols-2">
          <Input label="Name" value={form.name} onChange={(e)=>setForm((s)=>({...s, name:e.target.value}))} />
          <BankAccountSelect label="Bank account" value={form.bankAccountId} onChange={(e)=>setForm((s)=>({...s, bankAccountId:e.target.value}))} />
          <Input label="Minimum score" type="number" step="0.01" min="0" max="1" value={form.minConfidenceScore} onChange={(e)=>setForm((s)=>({...s, minConfidenceScore:e.target.value}))} />
        </div>
      </Modal>
    </div>
  );
}