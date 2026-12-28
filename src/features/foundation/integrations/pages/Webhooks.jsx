import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ban, Check, Copy, KeyRound, Plus, Webhook, X } from 'lucide-react';

import { useApi } from '../../../../shared/hooks/useApi.js';
import { makeIntegrationsApi } from '../api/integrations.api.js';
import { PageHeader } from '../../../../shared/components/layout/PageHeader.jsx';
import { ContentCard } from '../../../../shared/components/layout/ContentCard.jsx';
import { DataTable } from '../../../../shared/components/data/DataTable.jsx';
import { Badge } from '../../../../shared/components/ui/Badge.jsx';
import { Button } from '../../../../shared/components/ui/Button.jsx';
import { Input } from '../../../../shared/components/ui/Input.jsx';
import { Modal } from '../../../../shared/components/ui/Modal.jsx';
import { Select } from '../../../../shared/components/ui/Select.jsx';
import { confirmAction } from '../../../../shared/components/ui/confirmAction.jsx';
import { useToast } from '../../../../shared/components/ui/Toast.jsx';
import { statusLabel } from '../../../../shared/utils/labels.js';
import { formatDateTimeOrDash } from '../../../../shared/utils/formatDate.js';

const EVENTS = [
  { value: '*', label: 'All events' },
  { value: 'accounting.journal.approved', label: 'Journal approved' },
  { value: 'accounting.journal.posted', label: 'Journal posted' },
  { value: 'accounting.journal.rejected', label: 'Journal rejected' },
  { value: 'accounting.journal.reversed', label: 'Journal reversed' },
  { value: 'accounting.journal.voided', label: 'Journal voided' },
  { value: 'banking.bank_transactions.enrichment_failed', label: 'Bank transaction could not be matched' }
];
const eventLabel = (value) => EVENTS.find((event) => event.value === value)?.label ?? value;
const EMPTY_FORM = { eventType: '*', targetUrl: '' };
const QUERY_KEY = ['integrations', 'webhooks'];

export default function Webhooks() {
  const { http } = useApi();
  const api = useMemo(() => makeIntegrationsApi(http), [http]);
  const qc = useQueryClient();
  const toast = useToast();
  const [form, setForm] = useState(null);
  const [secret, setSecret] = useState(null);

  const listQ = useQuery({ queryKey: QUERY_KEY, queryFn: api.webhooks });
  const refresh = () => qc.invalidateQueries({ queryKey: QUERY_KEY });
  const onError = (error) => toast.error(error?.message ?? 'The change could not be saved');

  const create = useMutation({ mutationFn: api.createWebhook, onSuccess: (created) => { setForm(null); setSecret(created.secret); refresh(); }, onError });
  const rotate = useMutation({ mutationFn: api.rotateWebhookSecret, onSuccess: (updated) => { setSecret(updated.secret); refresh(); }, onError });
  const disable = useMutation({ mutationFn: api.disableWebhook, onSuccess: () => { toast.success('Webhook turned off'); refresh(); }, onError });

  const copySecret = async () => {
    try {
      await navigator.clipboard.writeText(secret);
      toast.success('Secret copied');
    } catch {
      toast.error('Copying is blocked. Select the secret and copy it yourself.');
    }
  };

  const columns = [
    { header: 'Event', render: (row) => eventLabel(row.event_type) },
    { header: 'Sent to', render: (row) => <span className="break-all">{row.target_url}</span> },
    { header: 'Status', render: (row) => <Badge tone={row.status === 'active' ? 'success' : 'muted'}>{statusLabel(row.status)}</Badge> },
    { header: 'Created', render: (row) => formatDateTimeOrDash(row.created_at) },
    {
      header: 'Actions',
      render: (row) => (
        <div className="flex gap-2">
          <Button iconOnly size="sm" variant="outline" leftIcon={KeyRound} disabled={row.status !== 'active'} onClick={async () => { if (await confirmAction('Create a new secret? The current one stops working straight away.')) rotate.mutate(row.id); }}>New secret</Button>
          <Button iconOnly size="sm" variant="outline" leftIcon={Ban} disabled={row.status !== 'active'} onClick={async () => { if (await confirmAction('Turn off this webhook? To use the address again you will need to add a new one.')) disable.mutate(row.id); }}>Turn off</Button>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Webhooks" subtitle="Tell another system when something happens in AptBooks." icon={Webhook} actions={<Button leftIcon={Plus} onClick={() => setForm(EMPTY_FORM)}>New webhook</Button>} />
      <ContentCard>
        {listQ.isError ? <div className="text-sm text-red-700">{listQ.error?.message}</div> : (
          <DataTable columns={columns} rows={listQ.data ?? []} isLoading={listQ.isLoading} empty={{ title: 'No webhooks', description: 'Add one to send events to another system.' }} />
        )}
      </ContentCard>

      <Modal
        open={Boolean(form)}
        onClose={() => setForm(null)}
        title="New webhook"
        footer={<div className="flex justify-end gap-2"><Button leftIcon={X} variant="ghost" onClick={() => setForm(null)}>Cancel</Button><Button leftIcon={Plus} loading={create.isPending} disabled={!form?.targetUrl.trim()} onClick={() => create.mutate({ ...form, targetUrl: form.targetUrl.trim() })}>Create webhook</Button></div>}
      >
        {form ? (
          <div className="space-y-4">
            <Select label="Event" value={form.eventType} onChange={(e) => setForm((current) => ({ ...current, eventType: e.target.value }))} options={EVENTS} />
            <Input label="Address to send to" type="url" placeholder="https://" value={form.targetUrl} onChange={(e) => setForm((current) => ({ ...current, targetUrl: e.target.value }))} />
          </div>
        ) : null}
      </Modal>

      <Modal
        open={Boolean(secret)}
        onClose={() => setSecret(null)}
        title="Webhook secret"
        footer={<div className="flex justify-end gap-2"><Button leftIcon={Copy} variant="outline" onClick={copySecret}>Copy</Button><Button leftIcon={Check} onClick={() => setSecret(null)}>Done</Button></div>}
      >
        <p className="text-sm text-slate-600">Save this now, because it is shown only once. The receiving system uses it to check that a message really came from AptBooks.</p>
        <code className="mt-3 block break-all rounded-lg bg-slate-100 p-3 text-sm text-slate-900">{secret}</code>
      </Modal>
    </div>
  );
}
