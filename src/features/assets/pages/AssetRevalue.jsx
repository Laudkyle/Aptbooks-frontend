import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Save, X, Send } from 'lucide-react';

import { useApi } from '../../../shared/hooks/useApi.js';
import { makeAssetsApi } from '../api/assets.api.js';
import { makeCoaApi } from '../../accounting/chartOfAccounts/api/coa.api.js';
import { makePeriodsApi } from '../../accounting/periods/api/periods.api.js';
import { toOptions, NONE_OPTION } from '../../../shared/utils/options.js';

import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { ContentCard } from '../../../shared/components/layout/ContentCard.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { Input } from '../../../shared/components/ui/Input.jsx';
import { Select } from '../../../shared/components/ui/Select.jsx';
import { AccountSelect } from '../../../shared/components/forms/AccountSelect.jsx';
import { Textarea } from '../../../shared/components/ui/Textarea.jsx';
import { ROUTES } from '../../../app/constants/routes.js';
import { useToast } from '../../../shared/components/ui/Toast.jsx';

export default function AssetRevalue() {
  const { id } = useParams();
  const nav = useNavigate(); const toast = useToast();
  const qc = useQueryClient();
  const { http } = useApi();
  const assetsApi = useMemo(() => makeAssetsApi(http), [http]);
  const coaApi = useMemo(() => makeCoaApi(http), [http]);
  const periodsApi = useMemo(() => makePeriodsApi(http), [http]);

  const { data: accountsRaw } = useQuery({
    queryKey: ['coa.accounts.list'],
    queryFn: async () => coaApi.list({ limit: 500 }),
    staleTime: 60_000
  });

  const { data: periodsRaw } = useQuery({
    queryKey: ['accounting.periods.list'],
    queryFn: async () => periodsApi.list(),
    staleTime: 60_000
  });

  const accountOptions = useMemo(() => [NONE_OPTION, ...toOptions(accountsRaw, {
    valueKey: 'id',
    label: (a) => `${a.code ?? ''} ${a.name ?? ''}`.trim() 
  })], [accountsRaw]);

  const periodOptions = useMemo(() => [NONE_OPTION, ...toOptions(periodsRaw, {
    valueKey: 'id',
    label: (p) => p.name ?? `${p.startDate ?? ''} → ${p.endDate ?? ''}`.trim()
  })], [periodsRaw]);

  const [form, setForm] = useState({"periodId": "", "entryDate": "", "newValue": 0, "revaluationReserveAccountId": "", "revaluationProfitLossAccountId": "", "memo": ""});
  const [saving, setSaving] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { periodId: form.periodId, entryDate: form.entryDate, newValue: String(form.newValue || '0').trim(), revaluationReserveAccountId: form.revaluationReserveAccountId, revaluationProfitLossAccountId: form.revaluationProfitLossAccountId || undefined, memo: form.memo || undefined };
      await assetsApi.revalueFixedAsset(id, payload);
      await qc.invalidateQueries({ queryKey: ['assets.fixedAsset', id] });
      await qc.invalidateQueries({ queryKey: ['assets.fixedAssets'] });
      toast.success('New value posted.');
      nav(ROUTES.assetsAssetDetail(id));
    } catch (error) { toast.error(error?.response?.data?.message ?? error?.message ?? 'The change could not be saved.'); } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Revalue Fixed Asset"
        subtitle="Revalue the asset to a new carrying amount."
        actions={
          <div className="flex items-center gap-2">
            <Button leftIcon={ArrowLeft} variant="ghost" onClick={() => nav(-1)}>
              Back
            </Button>
            <Button leftIcon={Save} onClick={onSubmit} disabled={saving}>
              Submit
            </Button>
          </div>
        }
      />

      <ContentCard>
        <form className="grid grid-cols-1 gap-4 md:grid-cols-2" onSubmit={onSubmit}>
          <Select label="Period" value={form.periodId} onChange={(e)=>setForm(s=>({...s, periodId:e.target.value}))} options={periodOptions} required />
<Input label="Entry date" type="date" value={form.entryDate} onChange={(e)=>setForm(s=>({...s, entryDate:e.target.value}))} required />
<Input label="New value" type="number" min="0" step="0.01" value={form.newValue} onChange={(e)=>setForm(s=>({...s, newValue:e.target.value}))} required />
<AccountSelect label="Revaluation reserve account" value={form.revaluationReserveAccountId} onChange={(e)=>setForm(s=>({...s, revaluationReserveAccountId:e.target.value}))} required />
<AccountSelect label="Profit or loss account (for a loss, or a gain that reverses one)" value={form.revaluationProfitLossAccountId} onChange={(e)=>setForm(s=>({...s, revaluationProfitLossAccountId:e.target.value}))} />
<Textarea className="md:col-span-2" label="Memo (optional)" value={form.memo} onChange={(e)=>setForm(s=>({...s, memo:e.target.value}))} />
          <div className="md:col-span-2 flex justify-end gap-2 pt-2">
            <Button leftIcon={X} type="button" variant="ghost" onClick={() => nav(-1)}>
              Cancel
            </Button>
            <Button leftIcon={Send} type="submit" disabled={saving}>
              Submit
            </Button>
          </div>
        </form>
      </ContentCard>
    </>
  );
}