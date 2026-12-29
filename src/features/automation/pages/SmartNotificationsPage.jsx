import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BellRing, Plus, RefreshCw, Play, X } from 'lucide-react';

import { useApi } from '../../../shared/hooks/useApi.js';
import { makeAutomationApi } from '../api/automation.api.js';
import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { ContentCard } from '../../../shared/components/layout/ContentCard.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { Input } from '../../../shared/components/ui/Input.jsx';
import { Select } from '../../../shared/components/ui/Select.jsx';
import { Modal } from '../../../shared/components/ui/Modal.jsx';
import { Badge } from '../../../shared/components/ui/Badge.jsx';
import { DataTable } from '../../../shared/components/data/DataTable.jsx';
import { useToast } from '../../../shared/components/ui/Toast.jsx';
import { statusLabel } from '../../../shared/utils/labels.js';
import { formatDateTimeOrDash } from '../../../shared/utils/formatDate.js';

const TRIGGER_LABELS = { recurring_due: 'Recurring transaction due', low_bank_balance: 'Low bank balance' };
const SEVERITY_TONES = { success: 'success', info: 'info', warning: 'warning', error: 'danger' };
const EMPTY_RULE = { code:'', name:'', triggerType:'recurring_due', severity:'info', threshold:'', maxItems:'20' };

function toPayload(rule) {
  const config = rule.triggerType === 'low_bank_balance'
    ? { threshold: Number(rule.threshold || 0) }
    : { maxItems: Number(rule.maxItems || 20) };
  return { code: rule.code, name: rule.name, triggerType: rule.triggerType, severity: rule.severity, config };
}

function rowsOf(d){ return Array.isArray(d?.items) ? d.items : Array.isArray(d?.data) ? d.data : Array.isArray(d) ? d : []; }

export default function SmartNotificationsPage() {
  const { http } = useApi();
  const api = useMemo(() => makeAutomationApi(http), [http]);
  const qc = useQueryClient();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [rule, setRule] = useState(EMPTY_RULE);
  const rulesQ = useQuery({ queryKey:['automation.smartNotifications.rules'], queryFn:()=>api.listSmartNotificationRules() });
  const eventsQ = useQuery({ queryKey:['automation.smartNotifications.events'], queryFn:()=>api.listSmartNotificationEvents(), staleTime:5_000 });
  const create = useMutation({ mutationFn:(payload)=>api.createSmartNotificationRule(payload), onSuccess:()=>{ toast.success('Notification rule created'); setOpen(false); setRule(EMPTY_RULE); qc.invalidateQueries({ queryKey:['automation.smartNotifications.rules'] }); }, onError:(e)=>toast.error(e?.message) });
  const run = useMutation({ mutationFn:(payload)=>api.runSmartNotifications(payload), onSuccess:(res)=>{ const d = res?.data ?? {}; toast.success(`Checked ${d.rulesEvaluated ?? 0} rule(s), created ${d.createdCount ?? 0} notification(s)`); eventsQ.refetch(); }, onError:(e)=>toast.error(e?.message) });
  const rules = rowsOf(rulesQ.data);
  const events = rowsOf(eventsQ.data);

  const ruleColumns = [
    { header: 'Code', render: (r) => <span className="font-medium text-slate-900">{r.code}</span> },
    { header: 'Name', render: (r) => r.name ?? '—' },
    { header: 'Trigger', render: (r) => TRIGGER_LABELS[r.trigger_type] ?? r.trigger_type ?? '—' },
    { header: 'Severity', render: (r) => statusLabel(r.severity ?? 'info') },
    { header: 'Enabled', render: (r) => <Badge tone={r.is_enabled ? 'success' : 'warning'}>{r.is_enabled ? 'Yes' : 'No'}</Badge> }
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Smart Notifications" subtitle="Configure automation-driven alerting and review delivery events from the latest runs." icon={BellRing} actions={<div className="flex gap-2"><Button leftIcon={Play} variant="outline" onClick={()=>run.mutate({})}>Run now</Button><Button leftIcon={Plus} onClick={()=>setOpen(true)}>New rule</Button></div>} />
      <div className="grid gap-4 xl:grid-cols-2">
        <ContentCard title="Notification rules"><DataTable columns={ruleColumns} rows={rules} isLoading={rulesQ.isLoading} empty={{ title: 'No smart notification rules', description: 'Create a rule to notify users when important accounting events occur.' }} /></ContentCard>
        <ContentCard title="Recent events" actions={<Button variant="outline" leftIcon={RefreshCw} onClick={()=>eventsQ.refetch()}>Refresh</Button>}>
          <div className="space-y-3">{events.map((e)=><div key={e.id} className="rounded-2xl border border-border-subtle p-4"><div className="flex items-center justify-between gap-3"><div className="font-medium text-slate-900">{e.title ?? 'Event'}</div><Badge tone={SEVERITY_TONES[e.severity] ?? 'default'}>{statusLabel(e.severity ?? 'info')}</Badge></div><div className="mt-2 text-sm text-slate-600">{e.body ?? '—'}</div><div className="mt-1 text-xs text-slate-500">{e.created_at ? formatDateTimeOrDash(e.created_at) : ''} · sent to {e.recipient_count ?? 1} user(s), read by {e.read_count ?? 0}</div></div>)}{!events.length && <div className="rounded-2xl border border-dashed border-border-subtle p-8 text-center text-sm text-slate-500">No notification events yet.</div>}</div>
        </ContentCard>
      </div>
      <Modal open={open} title="Create smart notification rule" onClose={()=>setOpen(false)} footer={<div className="flex justify-end gap-2"><Button leftIcon={X} variant="ghost" onClick={()=>setOpen(false)}>Cancel</Button><Button leftIcon={Plus} loading={create.isPending} disabled={!rule.code || !rule.name} onClick={()=>create.mutate(toPayload(rule))}>Create rule</Button></div>}>
        <div className="grid gap-4 md:grid-cols-2">
          <Input label="Code" value={rule.code} onChange={(e)=>setRule((s)=>({...s, code:e.target.value}))} />
          <Input label="Name" value={rule.name} onChange={(e)=>setRule((s)=>({...s, name:e.target.value}))} />
          <Select label="Trigger" value={rule.triggerType} onChange={(e)=>setRule((s)=>({...s, triggerType:e.target.value}))} options={Object.entries(TRIGGER_LABELS).map(([value,label])=>({ value, label }))} />
          <Select label="Severity" value={rule.severity} onChange={(e)=>setRule((s)=>({...s, severity:e.target.value}))} options={[{value:'info',label:'Info'},{value:'warning',label:'Warning'},{value:'error',label:'Error'}]} />
          {rule.triggerType === 'low_bank_balance'
            ? <Input label="Alert when balance is below" type="number" value={rule.threshold} onChange={(e)=>setRule((s)=>({...s, threshold:e.target.value}))} />
            : <Input label="Max notifications per run" type="number" min="1" value={rule.maxItems} onChange={(e)=>setRule((s)=>({...s, maxItems:e.target.value}))} />}
        </div>
      </Modal>
    </div>
  );
}
