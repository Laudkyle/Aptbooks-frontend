import React, { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { Select } from '../ui/Select.jsx';
import { Modal } from '../ui/Modal.jsx';
import { Input } from '../ui/Input.jsx';
import { Button } from '../ui/Button.jsx';
import { useToast } from '../ui/Toast.jsx';
import { useAccounts } from '../../hooks/useAccounts.js';
import { useApi } from '../../hooks/useApi.js';
import { usePermissions } from '../../hooks/usePermissions.js';
import { PERMISSIONS } from '../../../app/constants/permissions.js';
import { makeCoaApi } from '../../../features/accounting/chartOfAccounts/api/coa.api.js';
import { X, Plus } from 'lucide-react';

const CREATE_ACCOUNT_VALUE = '__create_new_account__';
const TYPE_OPTIONS = [
  { value: 'ASSET', label: 'Asset' },
  { value: 'LIABILITY', label: 'Liability' },
  { value: 'EQUITY', label: 'Equity' },
  { value: 'REVENUE', label: 'Revenue' },
  { value: 'EXPENSE', label: 'Expense' }
];

function accountTypeOptions(filters) {
  const allowed = Array.isArray(filters?.accountTypeCodes)
    ? filters.accountTypeCodes.map((value) => String(value).toUpperCase())
    : [];
  const supported = TYPE_OPTIONS.filter((option) => !allowed.length || allowed.includes(option.value));
  return supported.length ? supported : TYPE_OPTIONS;
}

function inferInitialType(filters) {
  return accountTypeOptions(filters)[0]?.value || 'ASSET';
}

function selectedEvent(value, name) {
  return { target: { value: String(value), name: name || undefined } };
}

function accountTypeCodeOf(account) {
  return String(account?.accountTypeCode ?? account?.account_type_code ?? '').toUpperCase();
}

function categoryNameOf(account) {
  return String(account?.categoryName ?? account?.category_name ?? '').trim();
}

export function AccountSelect({
  allowEmpty = true,
  emptyLabel = 'Select account',
  filters,
  options: overrideOptions,
  disabled,
  allowCreate = true,
  onChange,
  onAccountSelect,
  name,
  label,
  ...props
}) {
  const accountsQuery = useAccounts(filters);
  const parentAccountsQuery = useAccounts({ accountTypeCodes: filters?.accountTypeCodes });
  const { http } = useApi();
  const coaApi = useMemo(() => makeCoaApi(http), [http]);
  const qc = useQueryClient();
  const toast = useToast();
  const permissions = usePermissions();
  const canCreate = Boolean(allowCreate && permissions?.can?.(PERMISSIONS.accountingCoaManage));
  const [modalOpen, setModalOpen] = useState(false);
  const [createdOption, setCreatedOption] = useState(null);
  const [form, setForm] = useState(() => ({ code: '', name: '', parentAccountId: '', accountTypeCode: inferInitialType(filters), categoryName: '' }));

  const typeOptions = useMemo(() => accountTypeOptions(filters), [filters]);
  const availableOptions = (Array.isArray(overrideOptions) ? overrideOptions : accountsQuery.options) ?? [];
  const optionsWithCreated = createdOption && !availableOptions.some((option) => String(option.value) === String(createdOption.value))
    ? [...availableOptions, createdOption]
    : availableOptions;
  const selectOptions = [
    ...(allowEmpty ? [{ value: '', label: emptyLabel }] : []),
    ...(allowEmpty ? optionsWithCreated.filter((option) => String(option.value ?? '') !== '') : optionsWithCreated),
    ...(canCreate ? [{ value: CREATE_ACCOUNT_VALUE, label: '＋ Create new account…' }] : [])
  ];

  const resetForm = () => setForm({ code: '', name: '', parentAccountId: '', accountTypeCode: inferInitialType(filters), categoryName: '' });

  const createAccount = useMutation({
    mutationFn: () => coaApi.create({
      code: form.code.trim(),
      name: form.name.trim(),
      accountTypeCode: form.accountTypeCode,
      parentAccountId: form.parentAccountId || undefined,
      categoryName: form.categoryName.trim() || undefined,
      isPostable: true,
      status: 'active'
    }),
    onSuccess: async (account) => {
      const option = {
        value: String(account.id),
        label: `${account.code ? `${account.code} — ` : ''}${account.name || 'New account'}`,
        account
      };
      setCreatedOption(option);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['coa.accounts.unified'] }),
        qc.invalidateQueries({ queryKey: ['coa.accounts.list'] }),
        qc.invalidateQueries({ queryKey: ['coa.list'] })
      ]);
      setModalOpen(false);
      resetForm();
      onChange?.(selectedEvent(account.id, name));
      onAccountSelect?.(account);
      toast.success(`${option.label} created and selected.`);
    },
    onError: (error) => toast.error(error?.message || 'Could not create account.')
  });

  const openCreateModal = () => {
    resetForm();
    setModalOpen(true);
  };

  return (
    <>
      <Select
        {...props}
        name={name}
        label={label}
        disabled={disabled || accountsQuery.isLoading}
        options={selectOptions}
        onChange={(event) => {
          if (event.target.value === CREATE_ACCOUNT_VALUE) {
            openCreateModal();
            return;
          }
          const selected = optionsWithCreated.find((option) => String(option.value) === String(event.target.value));
          onChange?.(event);
          onAccountSelect?.(selected?.account || null);
        }}
      />

      <Modal
        open={modalOpen}
        title="Create account"
        onClose={() => !createAccount.isPending && setModalOpen(false)}
        footer={(
          <div className="flex justify-end gap-2">
            <Button leftIcon={X} variant="ghost" onClick={() => setModalOpen(false)} disabled={createAccount.isPending}>Cancel</Button>
            <Button leftIcon={Plus}
              onClick={() => createAccount.mutate()}
              loading={createAccount.isPending}
              disabled={!form.code.trim() || !form.name.trim() || !form.accountTypeCode}
            >
              Create & select
            </Button>
          </div>
        )}
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
            Creates an active, postable GL account. Selecting a parent inherits its account type and category.
          </div>
          <Select
            label="Parent account (optional)"
            value={form.parentAccountId}
            onChange={(event) => {
              const parentAccountId = event.target.value;
              const parent = parentAccountsQuery.options?.find((option) => String(option.value) === String(parentAccountId))?.account;
              setForm((current) => ({
                ...current,
                parentAccountId,
                accountTypeCode: parent ? (accountTypeCodeOf(parent) || current.accountTypeCode) : current.accountTypeCode,
                categoryName: parent ? (categoryNameOf(parent) || current.categoryName) : current.categoryName
              }));
            }}
            options={[
              { value: '', label: 'No parent — top-level account' },
              ...(parentAccountsQuery.options ?? [])
            ]}
          />
          <div className="grid gap-4 md:grid-cols-2">
            <Input
              label="Account code"
              value={form.code}
              onChange={(event) => setForm((current) => ({ ...current, code: event.target.value }))}
              placeholder="e.g. 1015"
              autoFocus
            />
            <Select
              label="Account type"
              value={form.accountTypeCode}
              onChange={(event) => setForm((current) => ({ ...current, accountTypeCode: event.target.value }))}
              options={typeOptions}
              disabled={Boolean(form.parentAccountId) || typeOptions.length === 1}
            />
          </div>
          <Input
            label="Account name"
            value={form.name}
            onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
            placeholder="e.g. Ecobank Current Account"
          />
          <Input
            label="Category (optional)"
            value={form.categoryName}
            onChange={(event) => setForm((current) => ({ ...current, categoryName: event.target.value }))}
            placeholder="Inherited from parent when available"
          />
        </div>
      </Modal>
    </>
  );
}
