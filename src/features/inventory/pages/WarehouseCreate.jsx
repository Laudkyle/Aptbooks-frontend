import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Save, X, Plus } from 'lucide-react';

import { ROUTES } from '../../../app/constants/routes.js';
import { useApi } from '../../../shared/hooks/useApi.js';
import { makeInventoryApi } from '../api/inventory.api.js';

import { useToast } from '../../../shared/components/ui/Toast.jsx';
import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { ContentCard } from '../../../shared/components/layout/ContentCard.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { Input } from '../../../shared/components/ui/Input.jsx';
import { Textarea } from '../../../shared/components/ui/Textarea.jsx';

export default function WarehouseCreate() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const { http } = useApi();
  const invApi = useMemo(() => makeInventoryApi(http), [http]);

  const [form, setForm] = useState({ code: '', name: '', address: '' });
  const [saving, setSaving] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await invApi.createWarehouse({ ...form, address: form.address ? form.address : null });
      await qc.invalidateQueries({ queryKey: ['inventory.warehouses'] });
      toast.success('Warehouse created');
      nav(ROUTES.inventoryWarehouses);
    } catch (error) {
      toast.error(error?.response?.data?.message ?? error?.message ?? 'The change could not be saved.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        title="New Warehouse"
        subtitle="Create a warehouse/location for stock."
        actions={
          <div className="flex items-center gap-2">
            <Button leftIcon={ArrowLeft} variant="ghost" onClick={() => nav(ROUTES.inventoryWarehouses)}>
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
          <Textarea className="md:col-span-2" label="Address (optional)" value={form.address} onChange={(e) => setForm((s) => ({ ...s, address: e.target.value }))} />

          <div className="md:col-span-2 flex justify-end gap-2 pt-2">
            <Button leftIcon={X} type="button" variant="ghost" onClick={() => nav(ROUTES.inventoryWarehouses)}>Cancel</Button>
            <Button leftIcon={Plus} type="submit" disabled={saving}>Create warehouse</Button>
          </div>
        </form>
      </ContentCard>
    </>
  );
}
