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
import { InventoryWarehouseSelect } from '../components/InventoryMasterSelects.jsx';
import { Textarea } from '../../../shared/components/ui/Textarea.jsx';

export default function StockCountCreate() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const { http } = useApi();
  const invApi = useMemo(() => makeInventoryApi(http), [http]);

  const [form, setForm] = useState({
    warehouseId: '',
    countDate: '',
    reference: '',
    memo: ''
  });
  const [saving, setSaving] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const created = await invApi.createStockCount({
        warehouseId: form.warehouseId,
        countDate: form.countDate,
        reference: form.reference ? form.reference : null,
        memo: form.memo ? form.memo : null
      });
      await qc.invalidateQueries({ queryKey: ['inventory.stockCounts'] });
      toast.success('Stock count created');
      nav(created?.id ? ROUTES.inventoryStockCountDetail(created.id) : ROUTES.inventoryStockCounts);
    } catch (error) {
      toast.error(error?.response?.data?.message ?? error?.message ?? 'The change could not be saved.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        title="New Stock Count"
        subtitle="Create a stock count sheet for a warehouse."
        actions={
          <div className="flex items-center gap-2">
            <Button leftIcon={ArrowLeft} variant="ghost" onClick={() => nav(ROUTES.inventoryStockCounts)}>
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
          <InventoryWarehouseSelect label="Warehouse" value={form.warehouseId} onChange={(e) => setForm((s) => ({ ...s, warehouseId: e.target.value }))} required />
          <Input label="Count date" type="date" value={form.countDate} onChange={(e) => setForm((s) => ({ ...s, countDate: e.target.value }))} required />

          <Input label="Reference (optional)" value={form.reference} onChange={(e) => setForm((s) => ({ ...s, reference: e.target.value }))} />
          <Textarea label="Memo (optional)" value={form.memo} onChange={(e) => setForm((s) => ({ ...s, memo: e.target.value }))} />

          <div className="md:col-span-2 flex justify-end gap-2 pt-2">
            <Button leftIcon={X} type="button" variant="ghost" onClick={() => nav(ROUTES.inventoryStockCounts)}>Cancel</Button>
            <Button leftIcon={Plus} type="submit" disabled={saving}>Create stock count</Button>
          </div>
        </form>
      </ContentCard>
    </>
  );
}
