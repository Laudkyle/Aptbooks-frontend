import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Pencil, Plug, Plus, Save, Trash2, X } from 'lucide-react';

import { useApi } from '../../../../shared/hooks/useApi.js';
import { usePermissions } from '../../../../shared/hooks/usePermissions.js';
import { PERMISSIONS } from '../../../../app/constants/permissions.js';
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

const TYPES = {
  webhook: { label: 'Web address', field: 'url', fieldLabel: 'Address' },
  odbc: { label: 'ODBC database', field: 'connectionString', fieldLabel: 'Connection string' },
  jdbc: { label: 'JDBC database', field: 'connectionString', fieldLabel: 'Connection string' }
};
const TYPE_OPTIONS = Object.entries(TYPES).map(([value, { label }]) => ({ value, label }));
const STATUS_OPTIONS = [{ value: 'enabled', label: 'Enabled' }, { value: 'disabled', label: 'Disabled' }];
const EMPTY_FORM = { id: null, type: 'webhook', name: '', status: 'disabled', address: '', config: {} };
const QUERY_KEY = ['integrations', 'connections'];

export default function Connections() {
  const { http } = useApi();
  const api = useMemo(() => makeIntegrationsApi(http), [http]);
  const canManage = usePermissions().hasAny([PERMISSIONS.integrationConnectionsManage]);
  const qc = useQueryClient();
  const toast = useToast();
  const [form, setForm] = useState(null);

  const listQ = useQuery({ queryKey: QUERY_KEY, queryFn: api.connections });
  const refresh = () => qc.invalidateQueries({ queryKey: QUERY_KEY });
  const onError = (error) => toast.error(error?.message ?? 'The change could not be saved');

  const save = useMutation({
    mutationFn: ({ id, type, name, status, address, config }) => {
      const field = TYPES[type]?.field;
      const body = { type, name: name.trim(), status, configJson: field ? { ...config, [field]: address.trim() } : config };
      return id ? api.updateConnection(id, body) : api.createConnection(body);
    },
    onSuccess: () => { toast.success('Connection saved'); setForm(null); refresh(); },
    onError
  });
  const test = useMutation({
    mutationFn: api.testConnection,
    onSuccess: (result) => { if (result.ok) toast.success('The settings are complete'); else toast.error('Settings are missing. Edit the connection and fill in its address.'); refresh(); },
    onError
  });
  const remove = useMutation({ mutationFn: api.deleteConnection, onSuccess: () => { toast.success('Connection deleted'); refresh(); }, onError });

  const edit = (row) => setForm({ id: row.id, type: row.type, name: row.name, status: row.status, address: row.config_json?.[TYPES[row.type]?.field] ?? '', config: row.config_json ?? {} });

  const columns = [
    { header: 'Name', render: (row) => <span className="font-medium">{row.name}</span> },
    { header: 'Type', render: (row) => TYPES[row.type]?.label ?? statusLabel(row.type) },
    { header: 'Status', render: (row) => <Badge tone={row.status === 'enabled' ? 'success' : row.status === 'error' ? 'danger' : 'muted'}>{statusLabel(row.status)}</Badge> },
    { header: 'Last checked', render: (row) => formatDateTimeOrDash(row.last_tested_at) },
    { header: 'Result', render: (row) => (!row.last_test_result ? '—' : row.last_test_result === 'success' ? 'Settings complete' : 'Settings missing') },
    ...(canManage ? [{
      header: 'Actions',
      render: (row) => (
        <div className="flex gap-2">
          <Button iconOnly size="sm" variant="outline" leftIcon={CheckCircle2} onClick={() => test.mutate(row.id)}>Check settings</Button>
          <Button iconOnly size="sm" variant="outline" leftIcon={Pencil} onClick={() => edit(row)}>Edit</Button>
          <Button iconOnly size="sm" variant="outline" leftIcon={Trash2} onClick={async () => { if (await confirmAction(`Delete "${row.name}"?`)) remove.mutate(row.id); }}>Delete</Button>
        </div>
      )
    }] : [])
  ];

  const typeOptions = form && !TYPES[form.type] ? [...TYPE_OPTIONS, { value: form.type, label: statusLabel(form.type) }] : TYPE_OPTIONS;

  return (
    <div className="space-y-4">
      <PageHeader title="Connections" subtitle="Saved settings for the other systems that AptBooks works with." icon={Plug} actions={canManage ? <Button leftIcon={Plus} onClick={() => setForm(EMPTY_FORM)}>New connection</Button> : null} />
      <ContentCard>
        {listQ.isError ? <div className="text-sm text-red-700">{listQ.error?.message}</div> : (
          <DataTable columns={columns} rows={listQ.data ?? []} isLoading={listQ.isLoading} empty={{ title: 'No connections', description: 'Saved connections to other systems appear here.' }} />
        )}
      </ContentCard>

      <Modal
        open={Boolean(form)}
        onClose={() => setForm(null)}
        title={form?.id ? 'Edit connection' : 'New connection'}
        footer={<div className="flex justify-end gap-2"><Button leftIcon={X} variant="ghost" onClick={() => setForm(null)}>Cancel</Button><Button leftIcon={Save} loading={save.isPending} disabled={!form?.name.trim()} onClick={() => save.mutate(form)}>Save</Button></div>}
      >
        {form ? (
          <div className="space-y-4">
            <Input label="Name" value={form.name} onChange={(e) => setForm((current) => ({ ...current, name: e.target.value }))} />
            <Select label="Type" value={form.type} onChange={(e) => setForm((current) => ({ ...current, type: e.target.value, address: '', config: {} }))} options={typeOptions} />
            {TYPES[form.type] ? <Input label={TYPES[form.type].fieldLabel} value={form.address} onChange={(e) => setForm((current) => ({ ...current, address: e.target.value }))} /> : null}
            <Select label="Status" value={form.status} onChange={(e) => setForm((current) => ({ ...current, status: e.target.value }))} options={STATUS_OPTIONS} />
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
