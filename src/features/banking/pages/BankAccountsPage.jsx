import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, CreditCard, ShieldCheck, Plus, Pencil, X, Save } from 'lucide-react';

import { useApi } from '../../../shared/hooks/useApi.js';
import { codeLabel } from '../../../shared/utils/labels.js';
import { makeBankingApi } from '../api/banking.api.js';
import { ContentCard } from '../../../shared/components/layout/ContentCard.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { Input } from '../../../shared/components/ui/Input.jsx';
import { Select } from '../../../shared/components/ui/Select.jsx';
import { CurrencySelect } from '../../../shared/components/forms/CurrencySelect.jsx';
import { AccountSelect } from '../../../shared/components/forms/AccountSelect.jsx';
import { Modal } from '../../../shared/components/ui/Modal.jsx';
import { useToast } from '../../../shared/components/ui/Toast.jsx';
import { formatMoney } from '../../../shared/utils/formatMoney.js';
import { FitText } from '../../../shared/components/ui/FitText.jsx';

function rowsOf(data) {
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.rows)) return data.rows;
  return Array.isArray(data) ? data : [];
}

const blank = {
  code: '', name: '', bankName: '', branchName: '', accountNumberMasked: '', swiftBic: '',
  accountType: 'current', currencyCode: 'GHS', glAccountId: '', minimumBalance: '0.00',
  overdraftLimit: '0.00', reconciliationTolerance: '0.01', isActive: true,
};

export default function BankAccountsPage() {
  const { http } = useApi();
  const api = useMemo(() => makeBankingApi(http), [http]);
  const qc = useQueryClient();
  const toast = useToast();
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(blank);
  const [search, setSearch] = useState('');

  const list = useQuery({ queryKey: ['banking.accounts'], queryFn: () => api.listAccounts() });
  const save = useMutation({
    mutationFn: () => modal?.id ? api.updateAccount(modal.id, form) : api.createAccount(form),
    onSuccess: async () => {
      toast.success(modal?.id ? 'Bank account updated.' : 'Bank account created.');
      setModal(null);
      setForm(blank);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['banking.accounts'] }),
        qc.invalidateQueries({ queryKey: ['banking.accounts.select'] }),
        qc.invalidateQueries({ queryKey: ['banking.workspace'] }),
        qc.invalidateQueries({ queryKey: ['treasury.dashboard'] }),
      ]);
    },
    onError: (error) => toast.error(error?.response?.data?.error?.message || error?.response?.data?.error || error.message),
  });

  const rows = rowsOf(list.data).filter((row) => !search || `${row.code} ${row.name} ${row.bank_name || ''} ${row.currency_code}`.toLowerCase().includes(search.toLowerCase()));
  const activeCount = rows.filter((row) => row.is_active !== false).length;
  const controlledCount = rows.filter((row) => !['0', '0.0', '0.00', '0.000000'].includes(String(row.reconciliation_tolerance ?? '0'))).length;
  const currencies = new Set(rows.map((row) => row.currency_code).filter(Boolean)).size;

  const openCreate = () => { setForm(blank); setModal({}); };
  const openEdit = (row) => {
    setForm({
      code: row.code || '', name: row.name || '', bankName: row.bank_name || '', branchName: row.branch_name || '',
      accountNumberMasked: row.account_number_masked || '', swiftBic: row.swift_bic || '', accountType: row.account_type || 'current',
      currencyCode: row.currency_code || 'GHS', glAccountId: row.gl_account_id || '', minimumBalance: String(row.minimum_balance || '0.00'),
      overdraftLimit: String(row.overdraft_limit || '0.00'), reconciliationTolerance: String(row.reconciliation_tolerance || '0.01'),
      isActive: row.is_active !== false,
    });
    setModal({ id: row.id });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-950">Bank Accounts</h1>
          <p className="mt-1 text-sm text-slate-500">GL-linked bank masters with native currency, operating limits and reconciliation policy.</p>
        </div>
        <Button leftIcon={Plus} onClick={openCreate}>New bank account</Button>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><Building2 className="h-5 w-5 text-slate-500"/><FitText className="mt-3 text-2xl font-bold" size="2xl">{activeCount}</FitText><div className="text-xs text-slate-500">Active bank accounts</div></div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><ShieldCheck className="h-5 w-5 text-slate-500"/><FitText className="mt-3 text-2xl font-bold" size="2xl">{controlledCount}</FitText><div className="text-xs text-slate-500">Accounts with explicit tolerance</div></div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><CreditCard className="h-5 w-5 text-slate-500"/><FitText className="mt-3 text-2xl font-bold" size="2xl">{currencies}</FitText><div className="text-xs text-slate-500">Operating currencies</div></div>
      </div>

      <ContentCard>
        <div className="mb-4 max-w-md"><Input label="Search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Code, institution, account name, currency"/></div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-left text-slate-500"><th className="py-2">Account</th><th>Institution</th><th>Currency</th><th className="text-right">Minimum</th><th className="text-right">Tolerance</th><th>Status</th><th></th></tr></thead>
            <tbody>{rows.map((row) => (
              <tr key={row.id} className="border-t">
                <td className="py-3"><div className="font-semibold text-slate-900">{row.code} · {row.name}</div><div className="text-xs text-slate-400">{codeLabel(row.account_type || 'current')} · {row.account_number_masked || 'number not stored'}</div></td>
                <td>{row.bank_name || '—'}{row.branch_name ? <div className="text-xs text-slate-400">{row.branch_name}</div> : null}</td>
                <td>{row.currency_code}</td>
                <td className="text-right">{formatMoney(row.minimum_balance || '0', row.currency_code)}</td>
                <td className="text-right">{formatMoney(row.reconciliation_tolerance || '0', row.currency_code)}</td>
                <td><span className={row.is_active !== false ? 'text-emerald-700' : 'text-slate-400'}>{row.is_active !== false ? 'Active' : 'Inactive'}</span></td>
                <td className="text-right"><Button iconOnly leftIcon={Pencil} size="sm" variant="secondary" onClick={() => openEdit(row)}>Edit</Button></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </ContentCard>

      <Modal
        open={!!modal}
        title={modal?.id ? 'Edit bank account' : 'Create bank account'}
        onClose={() => !save.isPending && setModal(null)}
        footer={<div className="flex justify-end gap-2"><Button leftIcon={X} variant="ghost" onClick={() => setModal(null)}>Cancel</Button><Button leftIcon={Save} onClick={() => save.mutate()} loading={save.isPending} disabled={!form.code || !form.name || !form.currencyCode || !form.glAccountId}>Save account</Button></div>}
      >
        <div className="grid gap-4 md:grid-cols-2">
          <Input label="Account code" value={form.code} onChange={(event) => setForm((state) => ({ ...state, code: event.target.value }))}/>
          <CurrencySelect label="Currency" value={form.currencyCode} onChange={(event) => setForm((state) => ({ ...state, currencyCode: event.target.value }))} allowEmpty/>
          <Input label="Account name" value={form.name} onChange={(event) => setForm((state) => ({ ...state, name: event.target.value }))}/>
          <Input label="Bank / institution" value={form.bankName} onChange={(event) => setForm((state) => ({ ...state, bankName: event.target.value }))}/>
          <Input label="Branch" value={form.branchName} onChange={(event) => setForm((state) => ({ ...state, branchName: event.target.value }))}/>
          <Input label="Masked account number" value={form.accountNumberMasked} onChange={(event) => setForm((state) => ({ ...state, accountNumberMasked: event.target.value }))}/>
          <Input label="SWIFT / BIC" value={form.swiftBic} onChange={(event) => setForm((state) => ({ ...state, swiftBic: event.target.value.toUpperCase() }))}/>
          <Select label="Account type" value={form.accountType} onChange={(event) => setForm((state) => ({ ...state, accountType: event.target.value }))} options={[{value:'current',label:'Current'},{value:'savings',label:'Savings'},{value:'money_market',label:'Money market'},{value:'mobile_money',label:'Mobile money'},{value:'other',label:'Other'}]}/>
          <div className="md:col-span-2">
            <AccountSelect label="GL Account" value={form.glAccountId} onChange={(event) => setForm((state) => ({ ...state, glAccountId: event.target.value }))} filters={{ accountTypeCodes: ['ASSET'] }} allowEmpty/>
            <p className="mt-1 text-xs text-slate-500">If the required GL bank account does not exist, choose <strong>＋ Create new account…</strong> directly in the dropdown.</p>
          </div>
          <Input label="Minimum balance" inputMode="decimal" value={form.minimumBalance} onChange={(event) => setForm((state) => ({ ...state, minimumBalance: event.target.value }))}/>
          <Input label="Overdraft limit" inputMode="decimal" value={form.overdraftLimit} onChange={(event) => setForm((state) => ({ ...state, overdraftLimit: event.target.value }))}/>
          <Input label="Reconciliation tolerance" inputMode="decimal" value={form.reconciliationTolerance} onChange={(event) => setForm((state) => ({ ...state, reconciliationTolerance: event.target.value }))}/>
          <Select label="Status" value={form.isActive ? 'active' : 'inactive'} onChange={(event) => setForm((state) => ({ ...state, isActive: event.target.value === 'active' }))} options={[{value:'active',label:'Active'},{value:'inactive',label:'Inactive'}]}/>
        </div>
      </Modal>
    </div>
  );
}
