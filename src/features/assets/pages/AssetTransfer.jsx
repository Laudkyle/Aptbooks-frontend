import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Save } from 'lucide-react';

import { useApi } from '../../../shared/hooks/useApi.js';
import { makeAssetsApi } from '../api/assets.api.js';
import { toOptions, NONE_OPTION } from '../../../shared/utils/options.js';

import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { ContentCard } from '../../../shared/components/layout/ContentCard.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { Input } from '../../../shared/components/ui/Input.jsx';
import { Select } from '../../../shared/components/ui/Select.jsx';
import { AssetDimensionSelect } from '../components/AssetMasterSelects.jsx';
import { Textarea } from '../../../shared/components/ui/Textarea.jsx';

export default function AssetTransfer() {
  const { id } = useParams();
  const nav = useNavigate();
  const qc = useQueryClient();
  const { http } = useApi();
  const assetsApi = useMemo(() => makeAssetsApi(http), [http]);

  const { data: dimensionsRaw } = useQuery({
    queryKey: ['assets.dimensionOptions'],
    queryFn: () => assetsApi.listDimensionOptions(),
    staleTime: 60_000
  });
  const dimensions = dimensionsRaw?.data ?? dimensionsRaw ?? {};
  const dimensionOptions = (key) => [NONE_OPTION, ...toOptions(dimensions[key] ?? [], {
    valueKey: 'id',
    label: (row) => `${row.code ?? ''} ${row.name ?? ''}`.trim() || 'Unnamed'
  })];

  const [form, setForm] = useState({"eventDate": "", "toLocationId": "", "toDepartmentId": "", "toCostCenterId": "", "reference": "", "memo": ""});
  const [saving, setSaving] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { eventDate: form.eventDate, toLocationId: form.toLocationId || null, toDepartmentId: form.toDepartmentId || null, toCostCenterId: form.toCostCenterId || null, reference: form.reference || null, memo: form.memo || null };
      await assetsApi.transferFixedAsset(id, payload);
      await qc.invalidateQueries({ queryKey: ['assets.fixedAsset', id] });
      await qc.invalidateQueries({ queryKey: ['assets.fixedAssets'] });
      nav(-1);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Transfer Fixed Asset"
        subtitle="Change asset assignment to location/department/cost center."
        actions={
          <div className="flex items-center gap-2">
            <Button variant="ghost" onClick={() => nav(-1)}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
            <Button onClick={onSubmit} disabled={saving}>
              <Save className="mr-2 h-4 w-4" />
              Submit
            </Button>
          </div>
        }
      />

      <ContentCard>
        <form className="grid grid-cols-1 gap-4 md:grid-cols-2" onSubmit={onSubmit}>
          <Input label="Event date" type="date" value={form.eventDate} onChange={(e)=>setForm(s=>({...s, eventDate:e.target.value}))} required />
<AssetDimensionSelect type="location" label="To location" value={form.toLocationId} onChange={(e)=>setForm(s=>({...s, toLocationId:e.target.value}))} />
<AssetDimensionSelect type="department" label="To department" value={form.toDepartmentId} onChange={(e)=>setForm(s=>({...s, toDepartmentId:e.target.value}))} />
<Select label="To cost center" value={form.toCostCenterId} onChange={(e)=>setForm(s=>({...s, toCostCenterId:e.target.value}))} options={dimensionOptions('costCenters')} />
<Input label="Reference (optional)" value={form.reference} onChange={(e)=>setForm(s=>({...s, reference:e.target.value}))} />
<Textarea className="md:col-span-2" label="Memo (optional)" value={form.memo} onChange={(e)=>setForm(s=>({...s, memo:e.target.value}))} />
          <div className="md:col-span-2 flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => nav(-1)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              Submit
            </Button>
          </div>
        </form>
      </ContentCard>
    </>
  );
}
