import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';

import { ROUTES } from '../../../app/constants/routes.js';
import { statusLabel } from '../../../shared/utils/labels.js';
import { LayoutDashboard, Plus, RefreshCw, X } from 'lucide-react';

import { useApi } from '../../../shared/hooks/useApi.js';
import { makePlanningApi } from '../api/planning.api.js';
import { generateUUID } from '../../../shared/utils/generateUUID.js';
import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { DataTable } from '../../../shared/components/data/DataTable.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { Modal } from '../../../shared/components/ui/Modal.jsx';
import { Input } from '../../../shared/components/ui/Input.jsx';

function arr(v) {
  if (!v) return [];
  if (Array.isArray(v)) return v;
  if (Array.isArray(v.data)) return v.data;
  return [];
}

export default function Dashboards() {
  const { http } = useApi();
  const api = useMemo(() => makePlanningApi(http), [http]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', description: '' });

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['reporting', 'dashboards'],
    queryFn: () => api.dashboards.list({ includeArchived: false, limit: 200, offset: 0 })
  });

  const rows = arr(data);
  const columns = useMemo(
    () => [
      { header: 'Name', render: (r) => <Link className="font-medium text-brand-primary hover:underline" to={ROUTES.analyticsDashboard(r.id)}>{r.name}</Link> },
      { header: 'Description', render: (r) => <span className="text-sm text-slate-700">{r.description ?? ''}</span> },
      { header: 'Status', render: (r) => <span className="text-xs text-slate-600">{statusLabel(r.status)}</span> }
    ],
    []
  );

  async function create() {
    await api.dashboards.create({
      name: form.name,
      description: form.description || null,
      layoutJson: {}
    }, { idempotencyKey: generateUUID() });
    setOpen(false);
    setForm({ name: '', description: '' });
    refetch();
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Dashboards"
        subtitle="Create dashboard layouts and widgets for KPI and planning monitoring."
        icon={LayoutDashboard}
        actions={
          <div className="flex items-center gap-2">
            <Button leftIcon={RefreshCw} variant="outline" onClick={() => refetch()}>
              Refresh
            </Button>
            <Button leftIcon={Plus} onClick={() => setOpen(true)}>
              New dashboard
            </Button>
          </div>
        }
      />

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <DataTable
          columns={columns}
          rows={rows}
          loading={isLoading}
          empty={{ title: 'No dashboards', description: 'Create a dashboard to organize KPI and planning views.' }}
        />
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="New dashboard">
        <div className="space-y-3">
          <Input label="Name" value={form.name} onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))} />
          <Input label="Description" value={form.description} onChange={(e) => setForm((s) => ({ ...s, description: e.target.value }))} />
          <div className="flex items-center justify-end gap-2 pt-2">
            <Button leftIcon={X} variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button leftIcon={Plus} onClick={create} disabled={!form.name}>
              Create
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
