import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Activity, Plus, Calculator, RefreshCw, X, BookOpen, Hash } from 'lucide-react';

import { useApi } from '../../../shared/hooks/useApi.js';
import { makePlanningApi } from '../api/planning.api.js';
import { makePeriodsApi } from '../../accounting/periods/api/periods.api.js';
import { accountsLookup } from '../../../shared/query/lookups.js';
import { readAllPages } from '../../../shared/paging/listPage.js';
import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { Tabs } from '../../../shared/components/ui/Tabs.jsx';
import { DataTable } from '../../../shared/components/data/DataTable.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { Modal } from '../../../shared/components/ui/Modal.jsx';
import { Input } from '../../../shared/components/ui/Input.jsx';
import { Select } from '../../../shared/components/ui/Select.jsx';
import { useToast } from '../../../shared/components/ui/Toast.jsx';
import { AccountSelect } from '../../../shared/components/forms/AccountSelect.jsx';
import { formatDateOrDash } from '../../../shared/utils/formatDate.js';
import { formatAmount } from '../../../shared/utils/formatMoney.js';
import { statusLabel } from '../../../shared/utils/labels.js';
import { toOptions, NONE_OPTION } from '../../../shared/utils/options.js';
import { errorText, nameOf, rowsOf } from '../utils/rows.js';
import { usePagedList } from '../../../shared/paging/usePagedList.js';
import { useLocalPage } from '../../../shared/paging/useLocalPage.js';

const BLANK = { code: '', name: '', accountId: '', status: 'active', category: '' };
const LONG = 60_000;

export default function KPIs() {
  const { http } = useApi();
  const api = useMemo(() => makePlanningApi(http), [http]);
  const periodsApi = useMemo(() => makePeriodsApi(http), [http]);
  const qc = useQueryClient();
  const toast = useToast();

  const [tab, setTab] = useState('definitions');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(BLANK);
  const [periodId, setPeriodId] = useState('');
  const [asOfDate, setAsOfDate] = useState('');
  const set = (key) => (e) => setForm((current) => ({ ...current, [key]: e.target.value }));

  // All of them: values show their names, and Compute works out every active one.
  const defsQ = useQuery({ queryKey: ['reporting', 'kpis', 'definitions'], queryFn: () => readAllPages(http, (client) => makePlanningApi(client).kpis.definitions.list({})) });
  const valuesQ = usePagedList({ queryKey: ['reporting', 'kpis', 'values', periodId || null], list: (client) => makePlanningApi(client).kpis.values.list({ periodId: periodId || null }) });
  const periodsQ = useQuery({ queryKey: ['periods', 'all'], queryFn: () => periodsApi.list({ limit: 500, offset: 0 }), staleTime: LONG });
  const accountsQ = useQuery(accountsLookup(http));

  const definitions = rowsOf(defsQ.data);
  const definitionsPage = useLocalPage(definitions);
  const periods = rowsOf(periodsQ.data);
  const accounts = rowsOf(accountsQ.data);
  const active = definitions.filter((definition) => definition.status === 'active');
  const refresh = () => qc.invalidateQueries({ queryKey: ['reporting', 'kpis'] });

  const create = useMutation({
    mutationFn: () => api.kpis.definitions.create({
      code: form.code, name: form.name, kpiType: 'ACCOUNT_BALANCE', accountId: form.accountId, status: form.status, category: form.category || null
    }),
    onSuccess: () => { toast.success('KPI saved.'); setOpen(false); setForm(BLANK); refresh(); },
    onError: (error) => toast.error(errorText(error, 'The KPI could not be saved.'))
  });
  // The server works out only the KPIs it is given, so every active one is named.
  const compute = useMutation({
    mutationFn: () => api.kpis.values.compute({ periodId, kpiDefinitionIds: active.map((definition) => definition.id), asOfDate: asOfDate || null }),
    onSuccess: () => { toast.success('KPI values worked out.'); refresh(); },
    onError: (error) => toast.error(errorText(error, 'The values could not be worked out.'))
  });

  const showingDefinitions = tab === 'definitions';
  const definitionColumns = [
    { header: 'Code', render: (r) => r.code },
    { header: 'Name', render: (r) => r.name },
    { header: 'Account', render: (r) => (r.account_id ? nameOf(accounts.find((account) => account.id === r.account_id), 'Unknown account') : '—') },
    { header: 'Category', render: (r) => r.category || '—' },
    { header: 'Status', render: (r) => statusLabel(r.status) }
  ];
  const valueColumns = [
    { header: 'KPI', render: (r) => nameOf(definitions.find((definition) => definition.id === r.kpi_definition_id), 'Unknown KPI') },
    { header: 'Period', render: (r) => nameOf(periods.find((period) => period.id === r.period_id), '—') },
    { header: 'As of', render: (r) => formatDateOrDash(r.as_of_date) },
    { header: 'Value', render: (r) => <span className="tabular-nums">{formatAmount(r.value ?? 0)}</span> }
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="KPIs"
        subtitle="Choose the figures you want to watch and see their value for each period."
        icon={Activity}
        actions={(
          <div className="flex items-center gap-2">
            <Button leftIcon={RefreshCw} variant="outline" onClick={refresh}>Refresh</Button>
            {showingDefinitions
              ? <Button leftIcon={Plus} onClick={() => setOpen(true)}>New KPI</Button>
              : <Button leftIcon={Calculator} onClick={() => compute.mutate()} loading={compute.isPending} disabled={!periodId || !active.length}>Compute</Button>}
          </div>
        )}
      />
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <Tabs value={tab} onValueChange={setTab} items={[{ value: 'definitions', label: 'Definitions', icon: BookOpen }, { value: 'values', label: 'Values', icon: Hash }]} />
        {showingDefinitions ? null : (
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
            <Select label="Period" value={periodId} onChange={(e) => setPeriodId(e.target.value)} options={[NONE_OPTION, ...toOptions(periods, { valueKey: 'id', label: (period) => nameOf(period) })]} />
            <Input label="As of date" type="date" value={asOfDate} onChange={(e) => setAsOfDate(e.target.value)} />
          </div>
        )}
        <div className="mt-4">
          <DataTable
            columns={showingDefinitions ? definitionColumns : valueColumns}
            rows={showingDefinitions ? definitionsPage.rows : valuesQ.rows}
            pager={showingDefinitions ? definitionsPage.pager : valuesQ.pager}
            loading={showingDefinitions ? defsQ.isLoading : valuesQ.isLoading}
            empty={showingDefinitions
              ? { title: 'No KPIs yet', description: 'Click New KPI to choose a figure to watch.' }
              : { title: 'No values yet', description: 'Choose a period, then click Compute.' }}
          />
        </div>
      </div>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="New KPI"
        footer={(
          <div className="flex justify-end gap-2">
            <Button leftIcon={X} variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button leftIcon={Plus} onClick={() => create.mutate()} loading={create.isPending} disabled={!form.code || !form.name || !form.accountId}>Save KPI</Button>
          </div>
        )}
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <Input label="Code" value={form.code} onChange={set('code')} placeholder="e.g., SALES" />
          <Input label="Name" value={form.name} onChange={set('name')} placeholder="e.g., Monthly sales" />
          <AccountSelect label="Account" value={form.accountId} onChange={set('accountId')} allowEmpty />
          <Select label="Status" value={form.status} onChange={set('status')} options={[{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }]} />
          <Input label="Category" value={form.category} onChange={set('category')} placeholder="Optional" />
        </div>
      </Modal>
    </div>
  );
}
