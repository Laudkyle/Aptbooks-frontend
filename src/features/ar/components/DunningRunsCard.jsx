import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Eye, Mail, PlayCircle } from 'lucide-react';

import { PERMISSIONS } from '../../../app/constants/permissions.js';
import { usePermissions } from '../../../shared/hooks/usePermissions.js';
import { ContentCard } from '../../../shared/components/layout/ContentCard.jsx';
import { DataTable } from '../../../shared/components/data/DataTable.jsx';
import { Badge } from '../../../shared/components/ui/Badge.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { Modal } from '../../../shared/components/ui/Modal.jsx';
import { confirmAction } from '../../../shared/components/ui/confirmAction.jsx';
import { useToast } from '../../../shared/components/ui/Toast.jsx';
import { formatDateTimeOrDash } from '../../../shared/utils/formatDate.js';
import { formatAmount } from '../../../shared/utils/formatMoney.js';
import { qk } from '../../../shared/query/keys.js';

const RUN_STATUS = {
  generated: { label: 'Waiting to be sent', tone: 'warning' },
  completed: { label: 'Completed', tone: 'success' },
  failed: { label: 'Some failed', tone: 'danger' }
};
const ITEM_STATUS = {
  pending: { label: 'Not sent', tone: 'warning' },
  sending: { label: 'Sending', tone: 'info' },
  sent: { label: 'Sent', tone: 'success' },
  failed: { label: 'Failed', tone: 'danger' }
};
const CHANNEL_LABELS = { email: 'Email', sms: 'SMS', whatsapp: 'WhatsApp', letter: 'Letter' };
const canStillSend = (item) => ['pending', 'failed'].includes(item.status);
const errorText = (e, fallback) => e?.response?.data?.message || e?.response?.data?.error || e?.message || fallback;

function StatusBadge({ map, status }) {
  const { label, tone } = map[status] ?? { label: status ?? '—', tone: 'muted' };
  return <Badge tone={tone}>{label}</Badge>;
}

function sentMessage({ sent = 0, failed = 0, missingEmail = 0 }) {
  const parts = [`${sent} sent`];
  if (failed) parts.push(`${failed} failed`);
  if (missingEmail) parts.push(`${missingEmail} skipped because the customer has no email address`);
  return `Reminders: ${parts.join(', ')}.`;
}

/** Dunning runs, with the reminders in each run and the buttons that send them. */
export function DunningRunsCard({ api, runs, rules, loading, onRun }) {
  const canRun = usePermissions().can(PERMISSIONS.collectionsDunningRun);
  const toast = useToast();
  const qc = useQueryClient();
  const [openRunId, setOpenRunId] = useState(null);

  const runKey = [...qk.dunningRuns, openRunId];
  const runQ = useQuery({ queryKey: runKey, queryFn: () => api.getDunningRun(openRunId), enabled: Boolean(openRunId) });
  const items = (runQ.data?.data ?? runQ.data)?.items ?? [];
  const waitingEmails = items.filter((item) => canStillSend(item) && item.message_preview?.channel === 'email');
  const refresh = () => qc.invalidateQueries({ queryKey: qk.dunningRuns });

  const send = useMutation({
    mutationFn: () => api.sendDunningRun(openRunId),
    onSuccess: (res) => {
      const result = res?.data ?? res ?? {};
      if (result.failed || result.missingEmail) toast.error(sentMessage(result));
      else toast.success(sentMessage(result));
    },
    onError: (e) => toast.error(errorText(e, 'The reminders could not be sent')),
    onSettled: refresh
  });
  const markSent = useMutation({
    mutationFn: (itemId) => api.markReminderSent(openRunId, itemId),
    onSuccess: () => toast.success('Reminder marked as sent'),
    onError: (e) => toast.error(errorText(e, 'The reminder could not be updated')),
    onSettled: refresh
  });

  const sendAll = async () => {
    const count = waitingEmails.length;
    if (await confirmAction(`Email ${count} payment ${count === 1 ? 'reminder' : 'reminders'} to customers now?`, { title: 'Send reminders', confirmText: 'Send' })) send.mutate();
  };

  const columns = [
    { header: 'Customer', render: (r) => <span className="font-medium text-slate-900">{r.partner_name ?? '—'}</span> },
    { header: 'Days past due', render: (r) => r.days_past_due },
    { header: 'Amount due', render: (r) => formatAmount(r.amount_due) },
    { header: 'Channel', render: (r) => CHANNEL_LABELS[r.message_preview?.channel] ?? 'No template' },
    { header: 'Status', render: (r) => <StatusBadge map={ITEM_STATUS} status={r.status} /> },
    {
      header: 'Actions',
      render: (r) => canRun && canStillSend(r)
        ? <Button iconOnly size="sm" variant="outline" leftIcon={Check} loading={markSent.isPending && markSent.variables === r.id} onClick={() => markSent.mutate(r.id)}>Mark as sent</Button>
        : null
    }
  ];

  return (
    <ContentCard title="Runs" actions={canRun ? <Button size="sm" leftIcon={PlayCircle} onClick={onRun} disabled={!rules.length}>Run</Button> : null}>
      <div className="space-y-3">
        {runs.length ? runs.map((r) => (
          <div key={r.id} className="rounded-2xl border border-border-subtle p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="font-medium text-slate-900">{r.rule_name ?? 'Dunning run'}</div>
                <div className="mt-1 text-xs text-slate-500">{formatDateTimeOrDash(r.run_at ?? r.created_at)}</div>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge map={RUN_STATUS} status={r.status} />
                <Button iconOnly size="sm" variant="outline" leftIcon={Eye} onClick={() => setOpenRunId(r.id)}>View reminders</Button>
              </div>
            </div>
          </div>
        )) : <div className="rounded-2xl border border-dashed border-border-subtle p-8 text-center text-sm text-slate-500">{loading ? 'Loading runs…' : 'No dunning runs yet.'}</div>}
      </div>

      <Modal
        open={Boolean(openRunId)}
        onClose={() => setOpenRunId(null)}
        title="Reminders in this run"
        footer={canRun && waitingEmails.length ? <div className="flex justify-end"><Button leftIcon={Mail} loading={send.isPending} onClick={sendAll}>Send {waitingEmails.length} by email</Button></div> : null}
      >
        <p className="mb-3 text-sm text-slate-600">Email reminders are sent from here. Send SMS, WhatsApp and letter reminders yourself, then mark them as sent.</p>
        <DataTable columns={columns} rows={items} isLoading={runQ.isLoading} empty={{ title: 'No reminders', description: 'No customer matched the rule on this date.' }} />
      </Modal>
    </ContentCard>
  );
}
