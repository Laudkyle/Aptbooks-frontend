import React, { useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useApi } from '../../../../shared/hooks/useApi.js';
import { makeExportsApi } from '../api/exports.api.js';
import { makePeriodsApi } from '../../periods/api/periods.api.js';
import { PageHeader } from '../../../../shared/components/layout/PageHeader.jsx';
import { ContentCard } from '../../../../shared/components/layout/ContentCard.jsx';
import { FilterBar } from '../../../../shared/components/data/FilterBar.jsx';
import { ExportButton } from '../../../../shared/components/data/ExportButton.jsx';
import { Select } from '../../../../shared/components/ui/Select.jsx';
import { AccountSelect } from '../../../../shared/components/forms/AccountSelect.jsx';
import { Input } from '../../../../shared/components/ui/Input.jsx';
import { useToast } from '../../../../shared/components/ui/Toast.jsx';
import { downloadBlob, filenameFromContentDisposition } from '../../../../shared/utils/fileDownload.js';


export default function ExportsHub() {
  const { http } = useApi();
  const api = useMemo(() => makeExportsApi(http), [http]);
  const periodsApi = useMemo(() => makePeriodsApi(http), [http]);
  const toast = useToast();

  const periodsQ = useQuery({ queryKey: ['periods'], queryFn: periodsApi.list, staleTime: 10_000 });

  const [periodId, setPeriodId] = useState('');
  const [format, setFormat] = useState('xlsx');
  const [accountId, setAccountId] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const periodOptions = [{ value: '', label: 'Select period…' }].concat((periodsQ.data ?? []).map((p) => ({ value: p.id, label: p.code })));

  const useExporter = (fn, qs, defaultName) =>
    useMutation({
      mutationFn: () => fn(qs),
      onSuccess: ({ blob, headers }) => {
        const name = filenameFromContentDisposition(headers?.['content-disposition']) || defaultName;
        downloadBlob(blob, name);
        toast.success('Export generated.');
      },
      onError: (e) => toast.error(e.message ?? 'Export failed')
    });

  const tb = useExporter(api.trialBalance, { periodId: periodId || undefined, format }, 'trial-balance.' + format);
  const gl = useExporter(api.generalLedger, { periodId: periodId || undefined, format }, 'general-ledger.' + format);
  const aa = useExporter(api.accountActivity, { accountId, fromDate, toDate, format }, 'account-activity.' + format);

  return (
    <div className="space-y-4">
      <PageHeader title="Exports" subtitle="Download trial balance, general ledger, and account activity." />

      <FilterBar>
        <Select label="Period" value={periodId} onChange={(e) => setPeriodId(e.target.value)} options={periodOptions} />
        <Select
          label="File type"
          value={format}
          onChange={(e) => setFormat(e.target.value)}
          options={[
            { value: 'xlsx', label: 'Excel' },
            { value: 'csv', label: 'CSV' },
            { value: 'json', label: 'JSON' }
          ]}
        />
      </FilterBar>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <ContentCard title="Trial Balance">
          <div className="text-sm text-slate-600">Every account with its debit or credit balance for the period.</div>
          <div className="mt-3">
            <ExportButton onClick={() => tb.mutate()} disabled={!periodId || tb.isPending}>
              Export trial balance
            </ExportButton>
          </div>
        </ContentCard>

        <ContentCard title="General Ledger">
          <div className="text-sm text-slate-600">Every posted entry in the period, account by account.</div>
          <div className="mt-3">
            <ExportButton onClick={() => gl.mutate()} disabled={!periodId || gl.isPending}>
              Export general ledger
            </ExportButton>
          </div>
        </ContentCard>
      </div>

      <ContentCard title="Account Activity Export">
        <FilterBar
          right={
            <ExportButton onClick={() => aa.mutate()} disabled={!accountId || !fromDate || !toDate || aa.isPending}>
              Export account activity
            </ExportButton>
          }
        >
          <AccountSelect label="Account" value={accountId} onChange={(e) => setAccountId(e.target.value)} allowEmpty />
          <Input label="From" type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          <Input label="To" type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
        </FilterBar>
        <div className="mt-3 text-xs text-slate-600">
          Choose an account and both dates. The file type above applies here too.
        </div>
      </ContentCard>
    </div>
  );
}