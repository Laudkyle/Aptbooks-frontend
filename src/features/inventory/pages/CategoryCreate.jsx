import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Save, X, Plus } from 'lucide-react';

import { ROUTES } from '../../../app/constants/routes.js';
import { useApi } from '../../../shared/hooks/useApi.js';
import { makeInventoryApi } from '../api/inventory.api.js';
import { makeCoaApi } from '../../accounting/chartOfAccounts/api/coa.api.js';
import { toOptions, NONE_OPTION } from '../../../shared/utils/options.js';

import { useToast } from '../../../shared/components/ui/Toast.jsx';
import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { ContentCard } from '../../../shared/components/layout/ContentCard.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { Input } from '../../../shared/components/ui/Input.jsx';
import { Select } from '../../../shared/components/ui/Select.jsx';
import { AccountSelect } from '../../../shared/components/forms/AccountSelect.jsx';

export default function CategoryCreate() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const { http } = useApi();
  const invApi = useMemo(() => makeInventoryApi(http), [http]);
  const coaApi = useMemo(() => makeCoaApi(http), [http]);

  const { data: accountsRaw } = useQuery({
    queryKey: ['coa.accounts.list'],
    queryFn: async () => coaApi.list({ limit: 500 }),
    staleTime: 60_000
  });

  const accountOptions = useMemo(() => {
    const opts = toOptions(accountsRaw, { valueKey: 'id', label: (a) => `${a.code ?? ''} ${a.name ?? ''}`.trim() || a.id });
    return [NONE_OPTION, ...opts];
  }, [accountsRaw]);

  const [form, setForm] = useState({
    code: '',
    name: '',
    inventoryAccountId: '',
    cogsAccountId: '',
    adjustmentAccountId: '',
    clearingAccountId: ''
  });
  const [saving, setSaving] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await invApi.createCategory(form);
      await qc.invalidateQueries({ queryKey: ['inventory.categories'] });
      toast.success('Category created');
      nav(ROUTES.inventoryCategories);
    } catch (error) {
      toast.error(error?.response?.data?.message ?? error?.message ?? 'The change could not be saved.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        title="New Item Category"
        subtitle="Create an inventory item category and map GL accounts."
        actions={
          <div className="flex items-center gap-2">
            <Button leftIcon={ArrowLeft} variant="ghost" onClick={() => nav(ROUTES.inventoryCategories)}>
              Back
            </Button>
            <Button leftIcon={Save} onClick={onSubmit} disabled={saving}>
              Create
            </Button>
          </div>
        }
      />

      <ContentCard>
        <form className="grid grid-cols-1 gap-4 md:grid-cols-2" onSubmit={onSubmit}>
          <Input label="Code" value={form.code} onChange={(e) => setForm((s) => ({ ...s, code: e.target.value }))} required />
          <Input label="Name" value={form.name} onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))} required />

          <AccountSelect label="Inventory account" value={form.inventoryAccountId} onChange={(e) => setForm((s) => ({ ...s, inventoryAccountId: e.target.value }))} filters={{ accountTypeCodes: ['ASSET'] }} required />
          <AccountSelect label="COGS account" value={form.cogsAccountId} onChange={(e) => setForm((s) => ({ ...s, cogsAccountId: e.target.value }))} filters={{ accountTypeCodes: ['EXPENSE'] }} required />
          <AccountSelect label="Adjustment account" value={form.adjustmentAccountId} onChange={(e) => setForm((s) => ({ ...s, adjustmentAccountId: e.target.value }))} allowEmpty required />
          <AccountSelect label="Clearing account" value={form.clearingAccountId} onChange={(e) => setForm((s) => ({ ...s, clearingAccountId: e.target.value }))} allowEmpty required />

          <div className="md:col-span-2 flex justify-end gap-2 pt-2">
            <Button leftIcon={X} type="button" variant="ghost" onClick={() => nav(ROUTES.inventoryCategories)}>Cancel</Button>
            <Button leftIcon={Plus} type="submit" disabled={saving}>Create category</Button>
          </div>
        </form>
      </ContentCard>
    </>
  );
}