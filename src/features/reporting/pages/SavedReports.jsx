import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FileText, PlayCircle, Plus, RefreshCw, X } from 'lucide-react';

import { ROUTES } from '../../../app/constants/routes.js';
import { useApi } from '../../../shared/hooks/useApi.js';
import { makePlanningApi } from '../api/planning.api.js';
import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { DataTable } from '../../../shared/components/data/DataTable.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { Input } from '../../../shared/components/ui/Input.jsx';
import { Modal } from '../../../shared/components/ui/Modal.jsx';
import { Select } from '../../../shared/components/ui/Select.jsx';
import { useToast } from '../../../shared/components/ui/Toast.jsx';
import { generateUUID } from '../../../shared/utils/generateUUID.js';
import { errorText, MANAGEMENT_REPORTS, reportName, rowsOf } from '../utils/rows.js';

const BLANK = { name: '', folder: '', templateKey: MANAGEMENT_REPORTS[0].key };
const LIST_KEY = ['reporting', 'reports', 'list'];

export default function SavedReports() {
  const { http } = useApi();
  const api = useMemo(() => makePlanningApi(http), [http]);
  const nav = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(BLANK);
  const set = (key) => (e) => setForm((current) => ({ ...current, [key]: e.target.value }));

  const { data, isLoading, refetch } = useQuery({
    queryKey: LIST_KEY,
    queryFn: () => api.savedReports.list({ includeArchived: 'false', limit: 100, offset: 0 })
  });

  const create = useMutation({
    mutationFn: () => api.savedReports.create({
      name: form.name.trim(), description: null, folder: form.folder.trim() || null, kind: 'management', templateKey: form.templateKey, parameters: {}
    }, { idempotencyKey: generateUUID() }),
    onSuccess: () => {
      toast.success('Report saved.');
      setOpen(false);
      setForm(BLANK);
      qc.invalidateQueries({ queryKey: LIST_KEY });
    },
    onError: (error) => toast.error(errorText(error, 'The report could not be saved.'))
  });

  // The server records the run and says which report it points to; that page shows the figures.
  const run = useMutation({
    mutationFn: (report) => api.savedReports.run(report.id, { versionId: null, scheduleId: null, parameters: [], maxRows: 500 }, { idempotencyKey: generateUUID() }),
    onSuccess: (reply) => {
      const key = (reply?.data ?? reply)?.output_json?.templateKey;
      if (!reportName(key)) { toast.error('This report points to a layout that is no longer available. Create it again.'); return; }
      nav(`${ROUTES.planningManagement}?report=${key}`);
    },
    onError: (error) => toast.error(errorText(error, 'The report could not be run.'))
  });

  const columns = [
    { header: 'Name', render: (report) => <span className="text-sm font-medium text-slate-900">{report.name || 'Untitled'}</span> },
    { header: 'Folder', render: (report) => report.folder || '—' },
    { header: 'Status', render: (report) => (report.is_archived ? 'Archived' : 'Active') },
    { header: '', render: (report) => (
      <div className="flex justify-end">
        <Button iconOnly size="sm" variant="outline" leftIcon={PlayCircle} disabled={run.isPending} onClick={() => run.mutate(report)}>Run</Button>
      </div>
    ) }
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Saved Reports"
        subtitle="Keep the reports you use often under your own names."
        icon={FileText}
        actions={(
          <div className="flex items-center gap-2">
            <Button leftIcon={RefreshCw} variant="outline" onClick={() => refetch()}>Refresh</Button>
            <Button leftIcon={Plus} onClick={() => setOpen(true)}>New report</Button>
          </div>
        )}
      />

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <DataTable columns={columns} rows={rowsOf(data)} loading={isLoading} empty={{ title: 'No saved reports', description: 'Click New report to save one.' }} />
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="New report"
        footer={(
          <div className="flex justify-end gap-2">
            <Button leftIcon={X} variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button leftIcon={Plus} onClick={() => create.mutate()} loading={create.isPending} disabled={!form.name.trim()}>Save report</Button>
          </div>
        )}
      >
        <div className="space-y-3">
          <Input label="Name" value={form.name} onChange={set('name')} />
          <Input label="Folder" value={form.folder} onChange={set('folder')} placeholder="Optional" />
          <Select label="Report" value={form.templateKey} onChange={set('templateKey')} options={MANAGEMENT_REPORTS.map((report) => ({ value: report.key, label: report.label }))} />
        </div>
      </Modal>
    </div>
  );
}
