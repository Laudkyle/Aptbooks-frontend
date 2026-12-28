import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarRange, Pencil, Plus, Save, Star, Trash2, X } from 'lucide-react';

import { useApi } from '../../../shared/hooks/useApi.js';
import { makeReportingConfigApi } from '../api/reportingConfig.api.js';
import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { ContentCard } from '../../../shared/components/layout/ContentCard.jsx';
import { DataTable } from '../../../shared/components/data/DataTable.jsx';
import { Badge } from '../../../shared/components/ui/Badge.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { Input } from '../../../shared/components/ui/Input.jsx';
import { Modal } from '../../../shared/components/ui/Modal.jsx';
import { confirmAction } from '../../../shared/components/ui/confirmAction.jsx';
import { useToast } from '../../../shared/components/ui/Toast.jsx';

const STANDARD_DAYS = [30, 60, 90];

// Each row holds only the last day of its range; the first day always follows
// on from the row above, so ranges can never overlap or leave a gap.
function toRows(buckets) {
  return buckets.filter((bucket) => bucket.end_days !== null).map((bucket) => ({ end: String(bucket.end_days) }));
}

function toBuckets(rows) {
  let start = 0;
  const buckets = rows.map((row, index) => {
    const end = Number(row.end);
    const bucket = { label: start === 0 && end === 0 ? 'Not overdue' : `${start}-${end} days`, start_days: start, end_days: end, sort_order: index + 1 };
    start = end + 1;
    return bucket;
  });
  return [...buckets, { label: `Over ${start - 1} days`, start_days: start, end_days: null, sort_order: buckets.length + 1 }];
}

function rowsError(rows) {
  let previous = -1;
  for (const row of rows) {
    const end = Number(row.end);
    if (row.end === '' || !Number.isInteger(end) || end < 0) return 'Enter a whole number of days in every range.';
    if (end <= previous) return 'Each range must end later than the one above it.';
    previous = end;
  }
  return rows.length ? null : 'Add at least one range.';
}

export default function AgingBucketSets() {
  const { http } = useApi();
  const api = useMemo(() => makeReportingConfigApi(http), [http]);
  const qc = useQueryClient();
  const toast = useToast();
  const [form, setForm] = useState(null);

  const setsQ = useQuery({ queryKey: ['reporting', 'config', 'aging-bucket-sets', 'manage'], queryFn: api.bucketSets });
  const refresh = () => qc.invalidateQueries({ queryKey: ['reporting', 'config', 'aging-bucket-sets'] });
  const onError = (error) => toast.error(error?.message ?? 'The change could not be saved');

  const openEdit = useMutation({
    mutationFn: async (set) => ({ set, buckets: await api.buckets(set.id) }),
    onSuccess: ({ set, buckets }) => setForm({ id: set.id, name: set.name, rows: toRows(buckets) }),
    onError
  });

  const save = useMutation({
    mutationFn: async ({ id, name, rows }) => {
      const set = id ? await api.updateBucketSet(id, { name }) : await api.createBucketSet({ name, is_default: !setsQ.data?.length });
      await api.replaceBuckets(set.id, toBuckets(rows));
    },
    onSuccess: () => { toast.success('Ageing ranges saved'); setForm(null); refresh(); },
    onError
  });
  const makeDefault = useMutation({ mutationFn: (id) => api.updateBucketSet(id, { is_default: true }), onSuccess: () => { toast.success('Default changed'); refresh(); }, onError });
  const remove = useMutation({ mutationFn: api.deleteBucketSet, onSuccess: () => { toast.success('Ageing ranges deleted'); refresh(); }, onError });

  const columns = [
    { header: 'Name', render: (set) => <span className="font-medium">{set.name}</span> },
    { header: 'Used by default', render: (set) => (set.is_default ? <Badge tone="success">Default</Badge> : '—') },
    {
      header: 'Actions',
      render: (set) => (
        <div className="flex gap-2">
          <Button iconOnly size="sm" variant="outline" leftIcon={Pencil} onClick={() => openEdit.mutate(set)}>Edit</Button>
          <Button iconOnly size="sm" variant="outline" leftIcon={Star} disabled={set.is_default} onClick={() => makeDefault.mutate(set.id)}>Use by default</Button>
          <Button iconOnly size="sm" variant="outline" leftIcon={Trash2} onClick={async () => { if (await confirmAction(`Delete "${set.name}"?`)) remove.mutate(set.id); }}>Delete</Button>
        </div>
      )
    }
  ];

  const error = form ? rowsError(form.rows) : null;
  const preview = form && !error ? toBuckets(form.rows) : [];
  const setRow = (index, end) => setForm((current) => ({ ...current, rows: current.rows.map((row, i) => (i === index ? { end } : row)) }));

  return (
    <div className="space-y-4">
      <PageHeader
        title="Ageing Ranges"
        subtitle="The day ranges that the AR and AP ageing reports use as columns."
        icon={CalendarRange}
        actions={<Button leftIcon={Plus} onClick={() => setForm({ id: null, name: '', rows: STANDARD_DAYS.map((days) => ({ end: String(days) })) })}>New ranges</Button>}
      />
      <ContentCard>
        {setsQ.isError ? <div className="text-sm text-red-700">{setsQ.error?.message}</div> : (
          <DataTable columns={columns} rows={setsQ.data ?? []} isLoading={setsQ.isLoading} empty={{ title: 'No ageing ranges yet', description: 'The reports use the standard ranges until you add your own.' }} />
        )}
      </ContentCard>

      <Modal
        open={Boolean(form)}
        onClose={() => setForm(null)}
        title={form?.id ? 'Edit ageing ranges' : 'New ageing ranges'}
        footer={<div className="flex justify-end gap-2"><Button leftIcon={X} variant="ghost" onClick={() => setForm(null)}>Cancel</Button><Button leftIcon={Save} loading={save.isPending} disabled={!form?.name.trim() || Boolean(error)} onClick={() => save.mutate({ ...form, name: form.name.trim() })}>Save</Button></div>}
      >
        {form ? (
          <div className="space-y-4">
            <Input label="Name" value={form.name} onChange={(e) => setForm((current) => ({ ...current, name: e.target.value }))} />
            {form.rows.map((row, index) => (
              <div key={index} className="flex items-end gap-2">
                <div className="flex-1"><Input label={`Range ${index + 1} ends after (days)`} type="number" min="0" step="1" value={row.end} onChange={(e) => setRow(index, e.target.value)} /></div>
                <Button iconOnly variant="outline" leftIcon={Trash2} onClick={() => setForm((current) => ({ ...current, rows: current.rows.filter((_, i) => i !== index) }))}>{`Remove range ${index + 1}`}</Button>
              </div>
            ))}
            <Button size="sm" variant="outline" leftIcon={Plus} onClick={() => setForm((current) => ({ ...current, rows: [...current.rows, { end: '' }] }))}>Add range</Button>
            <div className="text-sm text-slate-600">{error ?? `Report columns: ${preview.map((bucket) => bucket.label).join(', ')}`}</div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
