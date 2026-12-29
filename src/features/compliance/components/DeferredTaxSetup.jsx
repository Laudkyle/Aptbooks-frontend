import React, { useState } from 'react';
import { useMutation, useQueries, useQueryClient } from '@tanstack/react-query';
import { Plus, Save, X } from 'lucide-react';

import { qk } from '../../../shared/query/keys.js';
import { DataTable } from '../../../shared/components/data/DataTable.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { Input } from '../../../shared/components/ui/Input.jsx';
import { Modal } from '../../../shared/components/ui/Modal.jsx';
import { Select } from '../../../shared/components/ui/Select.jsx';
import { useToast } from '../../../shared/components/ui/Toast.jsx';
import { formatDate } from '../../../shared/utils/formatDate.js';
import { rateLabel, statusLabel } from '../../../shared/utils/labels.js';

const FORMS = {
  rateSet: { title: 'New rate set', empty: { authority_id: '', code: '', name: '' }, required: ['authority_id', 'code', 'name'], saved: 'Rate set saved.' },
  rate: { title: 'Add tax rate', empty: { rate: '', effective_from: '', effective_to: '' }, required: ['rate', 'effective_from'], saved: 'Tax rate saved.' },
  category: { title: 'New category', empty: { code: '', name: '' }, required: ['code', 'name'], saved: 'Category saved.' }
};

/** Tax rates and kinds of difference, which a deferred tax calculation cannot run without. */
export function DeferredTaxSetup({ api, authorityOptions, rateSets, categories }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [open, setOpen] = useState(null);
  const [form, setForm] = useState({});

  const lines = useQueries({
    queries: rateSets.map((rateSet) => ({ queryKey: qk.ias12RateSetLines(rateSet.id), queryFn: () => api.listRateSetLines(rateSet.id) }))
  });
  const ratesOf = (rateSet) => {
    const reply = lines[rateSets.indexOf(rateSet)]?.data;
    return Array.isArray(reply) ? reply : reply?.data ?? [];
  };

  const show = (kind, rateSet = null) => {
    setForm(FORMS[kind].empty);
    setOpen({ kind, rateSet });
  };
  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  const save = useMutation({
    mutationFn: () => {
      if (open.kind === 'rateSet') return api.createRateSet(form);
      if (open.kind === 'category') return api.createTempDifferenceCategory(form);
      return api.createRateSetLine(open.rateSet.id, {
        rate: Number(form.rate) / 100, effective_from: form.effective_from, effective_to: form.effective_to || undefined
      });
    },
    onSuccess: async () => {
      toast.success(FORMS[open.kind].saved);
      setOpen(null);
      await Promise.all([
        qc.invalidateQueries({ queryKey: qk.ias12RateSets }),
        qc.invalidateQueries({ queryKey: qk.ias12TempDiffCategories })
      ]);
    },
    onError: (error) => toast.error(error?.response?.data?.message ?? 'Could not save.')
  });

  const kind = open?.kind;
  const complete = kind && FORMS[kind].required.every((key) => String(form[key] ?? '').trim());

  return (
    <div className="mt-6 space-y-6">
      <section>
        <div className="mb-3 flex items-center justify-between">
          <div className="text-sm font-medium text-slate-900">Tax rates</div>
          <Button leftIcon={Plus} onClick={() => show('rateSet')}>New rate set</Button>
        </div>
        <DataTable
          rows={rateSets}
          columns={[
            { header: 'Name', render: (r) => r.name },
            { header: 'Code', render: (r) => r.code },
            { header: 'Authority', render: (r) => r.authority_name ?? '—' },
            {
              header: 'Rates',
              render: (r) => ratesOf(r).map((line) => (
                <div key={line.id}>{`${rateLabel(line.rate)} from ${formatDate(line.effective_from)}${line.effective_to ? ` to ${formatDate(line.effective_to)}` : ''}`}</div>
              ))
            },
            { header: 'Status', render: (r) => statusLabel(r.status) },
            { header: 'Actions', render: (r) => <Button iconOnly size="sm" variant="secondary" leftIcon={Plus} onClick={() => show('rate', r)}>Add tax rate</Button> }
          ]}
          empty={{ title: 'No tax rates', description: 'Create a rate set, then add the tax rate and the date it starts.' }}
        />
      </section>
      <section>
        <div className="mb-3 flex items-center justify-between">
          <div className="text-sm font-medium text-slate-900">Categories of difference</div>
          <Button leftIcon={Plus} onClick={() => show('category')}>New category</Button>
        </div>
        <DataTable
          rows={categories}
          columns={[
            { header: 'Name', render: (r) => r.name },
            { header: 'Code', render: (r) => r.code },
            { header: 'Status', render: (r) => statusLabel(r.status) }
          ]}
          empty={{ title: 'No categories', description: 'Add categories such as Property and equipment, or Provisions.' }}
        />
      </section>

      <Modal
        open={!!open}
        title={kind ? FORMS[kind].title : ''}
        onClose={() => setOpen(null)}
        footer={
          <div className="flex justify-end gap-2">
            <Button leftIcon={X} variant="secondary" onClick={() => setOpen(null)}>Cancel</Button>
            <Button leftIcon={Save} loading={save.isPending} disabled={!complete} onClick={() => save.mutate()}>Save</Button>
          </div>
        }
      >
        <div className="grid gap-4 md:grid-cols-2">
          {kind === 'rateSet' ? <Select label="Tax authority" value={form.authority_id} onChange={set('authority_id')} options={authorityOptions} /> : null}
          {kind === 'rate' ? (
            <>
              <Input label="Tax rate (%)" type="number" min="0" max="100" value={form.rate} onChange={set('rate')} />
              <Input label="Starts on" type="date" value={form.effective_from} onChange={set('effective_from')} />
              <Input label="Ends on (optional)" type="date" value={form.effective_to} onChange={set('effective_to')} />
            </>
          ) : (
            <>
              <Input label="Code" value={form.code ?? ''} onChange={set('code')} />
              <Input label="Name" value={form.name ?? ''} onChange={set('name')} />
            </>
          )}
        </div>
      </Modal>
    </div>
  );
}
