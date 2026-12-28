import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, RefreshCw, Trash2 } from 'lucide-react';

import { useApi } from '../../../shared/hooks/useApi.js';
import { makeReportingConfigApi } from '../api/reportingConfig.api.js';
import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { ContentCard } from '../../../shared/components/layout/ContentCard.jsx';
import { DataTable } from '../../../shared/components/data/DataTable.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { Input } from '../../../shared/components/ui/Input.jsx';
import { Select } from '../../../shared/components/ui/Select.jsx';
import { confirmAction } from '../../../shared/components/ui/confirmAction.jsx';
import { useToast } from '../../../shared/components/ui/Toast.jsx';
import { codeLabel } from '../../../shared/utils/labels.js';

const SECTION_OPTIONS = ['operating', 'investing', 'financing'].map((value) => ({ value, label: `${codeLabel(value)} activities` }));
const keyOf = (category) => (category ? `${category.section}:${category.code}` : '');
const QUERY_KEY = ['reporting', 'config', 'cash-flow'];

export default function CashFlowSetup() {
  const { http } = useApi();
  const api = useMemo(() => makeReportingConfigApi(http), [http]);
  const qc = useQueryClient();
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState({ section: 'operating', name: '' });

  const setupQ = useQuery({ queryKey: QUERY_KEY, queryFn: api.cashFlow });
  const categories = setupQ.data?.categories ?? [];
  const accounts = setupQ.data?.accounts ?? [];

  const onSuccess = (message) => () => {
    toast.success(message);
    qc.invalidateQueries({ queryKey: QUERY_KEY });
    qc.invalidateQueries({ queryKey: ['cashFlow'] });
  };
  const onError = (error) => toast.error(error?.message ?? 'The change could not be saved');
  const update = useMutation({ mutationFn: ({ id, ...body }) => api.updateCashFlowAccount(id, body), onSuccess: onSuccess('Account updated'), onError });
  const create = useMutation({ mutationFn: api.createCashFlowCategory, onSuccess: () => { setDraft((current) => ({ ...current, name: '' })); onSuccess('Line added')(); }, onError });
  const remove = useMutation({ mutationFn: api.deleteCashFlowCategory, onSuccess: onSuccess('Line deleted'), onError });

  const term = search.trim().toLowerCase();
  const shown = accounts.filter((account) => !term || `${account.code} ${account.name}`.toLowerCase().includes(term));
  const custom = categories.filter((category) => !category.is_default);
  const categoryOptions = categories.map((category) => ({ value: keyOf(category), label: `${codeLabel(category.section)}: ${category.name}` }));

  const columns = [
    { header: 'Account', render: (account) => <span><span className="font-medium">{account.code}</span> {account.name}</span> },
    { header: 'Type', render: (account) => codeLabel(account.type) },
    {
      header: 'Cash account',
      render: (account) => (
        <input
          type="checkbox"
          aria-label={`${account.name} is a cash account`}
          title={account.is_bank_account ? 'Linked to a bank account, so it always counts as cash' : undefined}
          checked={account.is_cash}
          disabled={account.is_bank_account || account.type !== 'ASSET' || update.isPending}
          onChange={(e) => update.mutate({ id: account.id, isCash: e.target.checked })}
        />
      )
    },
    {
      header: 'Line on the statement',
      render: (account) => (account.is_cash ? <span className="text-slate-500">Part of the cash balance</span> : (
        <Select
          aria-label={`Cash flow line for ${account.name}`}
          value={keyOf(account.category)}
          disabled={update.isPending}
          onChange={(e) => {
            const [section, code] = e.target.value.split(':');
            update.mutate({ id: account.id, category: code ? { section, code } : null });
          }}
          options={[{ value: '', label: `Automatic (${account.suggested_category.name})` }, ...categoryOptions]}
        />
      ))
    }
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Cash Flow Setup" subtitle="Choose which accounts are cash and where the others appear on the cash flow statement." icon={RefreshCw} />

      <ContentCard title="Your own statement lines">
        <div className="grid items-end gap-3 md:grid-cols-3">
          <Select label="Section" value={draft.section} onChange={(e) => setDraft((current) => ({ ...current, section: e.target.value }))} options={SECTION_OPTIONS} />
          <Input label="Line name" value={draft.name} onChange={(e) => setDraft((current) => ({ ...current, name: e.target.value }))} />
          <Button leftIcon={Plus} loading={create.isPending} disabled={!draft.name.trim()} onClick={() => create.mutate({ section: draft.section, name: draft.name.trim() })}>Add line</Button>
        </div>
        {custom.length ? (
          <ul className="mt-4 divide-y divide-slate-100">
            {custom.map((category) => (
              <li key={category.id} className="flex items-center justify-between py-2 text-sm">
                <span>{category.name} <span className="text-slate-500">({codeLabel(category.section)})</span></span>
                <Button iconOnly size="sm" variant="outline" leftIcon={Trash2} onClick={async () => { if (await confirmAction(`Delete "${category.name}"? Its accounts go back to Automatic.`)) remove.mutate(category.id); }}>Delete line</Button>
              </li>
            ))}
          </ul>
        ) : null}
      </ContentCard>

      <ContentCard title="Accounts">
        <div className="mb-3 max-w-sm"><Input label="Search accounts" type="search" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        {setupQ.isError ? <div className="text-sm text-red-700">{setupQ.error?.message}</div> : (
          <DataTable columns={columns} rows={shown} isLoading={setupQ.isLoading} empty={{ title: 'No accounts found', description: 'Try another search.' }} />
        )}
      </ContentCard>
    </div>
  );
}
