import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { Select } from '../ui/Select.jsx';
import { Modal } from '../ui/Modal.jsx';
import { Input } from '../ui/Input.jsx';
import { Button } from '../ui/Button.jsx';
import { CurrencySelect } from './CurrencySelect.jsx';
import { AccountSelect } from './AccountSelect.jsx';
import { useToast } from '../ui/Toast.jsx';
import { useApi } from '../../hooks/useApi.js';
import { usePermissions } from '../../hooks/usePermissions.js';
import { PERMISSIONS } from '../../../app/constants/permissions.js';
import { makeBankingApi } from '../../../features/banking/api/banking.api.js';
import { X, Plus } from 'lucide-react';

const CREATE_BANK_ACCOUNT_VALUE = '__create_new_bank_account__';

function normalizeRows(data) {
  if (Array.isArray(data?.data?.items)) return data.data.items;
  if (Array.isArray(data?.data?.rows)) return data.data.rows;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.rows)) return data.rows;
  if (Array.isArray(data)) return data;
  return [];
}

function labelOf(account) {
  const code = account?.code ?? account?.account_code ?? '';
  const name = account?.name ?? account?.account_name ?? '';
  const currency = account?.currency_code ?? account?.currencyCode ?? '';
  const main = [code, name].filter(Boolean).join(' — ');
  return currency ? `${main} (${currency})` : main || String(account?.id ?? '');
}

function syntheticEvent(value, name) {
  return { target: { value: String(value), name: name || undefined } };
}

export function BankAccountSelect({
  allowEmpty = true,
  emptyLabel = 'Select bank account',
  options: overrideOptions,
  disabled,
  onlyActive = true,
  allowCreate = true,
  onChange,
  name,
  label,
  ...props
}) {
  const { http } = useApi();
  const bankingApi = useMemo(() => makeBankingApi(http), [http]);
  const qc = useQueryClient();
  const toast = useToast();
  const permissions = usePermissions();
  const canCreate = Boolean(allowCreate && permissions?.can?.(PERMISSIONS.bankingAccountsManage));
  const [modalOpen, setModalOpen] = useState(false);
  const [createdOption, setCreatedOption] = useState(null);
  const blankForm = { code:'', name:'', bankName:'', branchName:'', accountNumberMasked:'', swiftBic:'', accountType:'current', currencyCode:'', glAccountId:'', minimumBalance:'0.00', overdraftLimit:'0.00', reconciliationTolerance:'0.01' };
  const [form, setForm] = useState(blankForm);

  const accountsQuery = useQuery({
    queryKey: ['banking.accounts.select', { onlyActive }],
    queryFn: () => bankingApi.listAccounts(),
    staleTime: 60_000
  });

  const accounts = useMemo(() => {
    const rows = normalizeRows(accountsQuery.data);
    return onlyActive ? rows.filter((a) => a.is_active !== false && a.isActive !== false) : rows;
  }, [accountsQuery.data, onlyActive]);

  const options = useMemo(() => {
    const base = overrideOptions?.length
      ? overrideOptions
      : accounts.map((account) => ({ value: String(account.id), label: labelOf(account), account }));
    if (createdOption && !base.some((option) => String(option.value) === String(createdOption.value))) {
      return [...base, createdOption];
    }
    return base;
  }, [accounts, createdOption, overrideOptions]);

  const selectOptions = [
    ...(allowEmpty ? [{ value: '', label: emptyLabel }] : []),
    ...options,
    ...(canCreate ? [{ value: CREATE_BANK_ACCOUNT_VALUE, label: '＋ Create new bank account…' }] : [])
  ];

  const createBankAccount = useMutation({
    mutationFn: () => bankingApi.createAccount({
      code: form.code.trim(),
      name: form.name.trim(),
      currencyCode: form.currencyCode,
      glAccountId: form.glAccountId,
      bankName: form.bankName.trim() || null,
      branchName: form.branchName.trim() || null,
      accountNumberMasked: form.accountNumberMasked.trim() || null,
      swiftBic: form.swiftBic.trim() || null,
      accountType: form.accountType,
      minimumBalance: form.minimumBalance || '0.00',
      overdraftLimit: form.overdraftLimit || '0.00',
      reconciliationTolerance: form.reconciliationTolerance || '0.01',
      isActive: true
    }),
    onSuccess: async (account) => {
      const option = { value: String(account.id), label: labelOf(account), account };
      setCreatedOption(option);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['banking.accounts'] }),
        qc.invalidateQueries({ queryKey: ['banking.accounts.select'] })
      ]);
      setModalOpen(false);
      setForm(blankForm);
      onChange?.(syntheticEvent(account.id, name), account);
      toast.success(`${option.label} created and selected.`);
    },
    onError: (error) => toast.error(error?.message || 'Could not create bank account.')
  });

  return (
    <>
      <Select
        {...props}
        name={name}
        label={label}
        disabled={disabled || accountsQuery.isLoading}
        options={selectOptions}
        onChange={(event) => {
          if (event.target.value === CREATE_BANK_ACCOUNT_VALUE) {
            setModalOpen(true);
            return;
          }
          const selected = options.find((option) => String(option.value) === String(event.target.value));
          onChange?.(event, selected?.account ?? null);
        }}
      />

      <Modal
        open={modalOpen}
        title="Create bank account"
        onClose={() => !createBankAccount.isPending && setModalOpen(false)}
        footer={(
          <div className="flex justify-end gap-2">
            <Button leftIcon={X} variant="ghost" onClick={() => setModalOpen(false)} disabled={createBankAccount.isPending}>Cancel</Button>
            <Button leftIcon={Plus}
              onClick={() => createBankAccount.mutate()}
              loading={createBankAccount.isPending}
              disabled={!form.code.trim() || !form.name.trim() || !form.currencyCode || !form.glAccountId}
            >
              Create & select
            </Button>
          </div>
        )}
      >
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Input label="Bank account code" value={form.code} onChange={(e) => setForm((s) => ({ ...s, code: e.target.value }))} placeholder="e.g. GCB-001" autoFocus />
            <CurrencySelect label="Currency" value={form.currencyCode} onChange={(e) => setForm((s) => ({ ...s, currencyCode: e.target.value }))} allowEmpty />
          </div>
          <Input label="Bank account name" value={form.name} onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))} placeholder="e.g. GCB Main Account" />
          <div className="grid gap-4 md:grid-cols-2">
            <Input label="Bank / institution" value={form.bankName} onChange={(e)=>setForm(s=>({...s,bankName:e.target.value}))} placeholder="e.g. GCB Bank" />
            <Input label="Branch" value={form.branchName} onChange={(e)=>setForm(s=>({...s,branchName:e.target.value}))} />
            <Input label="Masked account number" value={form.accountNumberMasked} onChange={(e)=>setForm(s=>({...s,accountNumberMasked:e.target.value}))} placeholder="•••• 1234" />
            <Input label="SWIFT / BIC" value={form.swiftBic} onChange={(e)=>setForm(s=>({...s,swiftBic:e.target.value.toUpperCase()}))} />
            <Select label="Account type" value={form.accountType} onChange={(e)=>setForm(s=>({...s,accountType:e.target.value}))} options={[{value:'current',label:'Current'},{value:'savings',label:'Savings'},{value:'money_market',label:'Money market'},{value:'mobile_money',label:'Mobile money'},{value:'other',label:'Other'}]} />
            <Input label="Reconciliation tolerance" value={form.reconciliationTolerance} onChange={(e)=>setForm(s=>({...s,reconciliationTolerance:e.target.value}))} inputMode="decimal" />
            <Input label="Minimum balance" value={form.minimumBalance} onChange={(e)=>setForm(s=>({...s,minimumBalance:e.target.value}))} inputMode="decimal" />
            <Input label="Overdraft limit" value={form.overdraftLimit} onChange={(e)=>setForm(s=>({...s,overdraftLimit:e.target.value}))} inputMode="decimal" />
          </div>
          <AccountSelect
            label="Linked GL account"
            value={form.glAccountId}
            onChange={(e) => setForm((s) => ({ ...s, glAccountId: e.target.value }))}
            filters={{ accountTypeCodes: ['ASSET'] }}
            allowEmpty
            emptyLabel="Select GL account"
          />
          <p className="text-xs text-slate-500">The bank account will be active immediately. Its linked GL account can also be created here if needed.</p>
        </div>
      </Modal>
    </>
  );
}
