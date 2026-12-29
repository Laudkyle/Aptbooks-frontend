import React, { useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Play } from 'lucide-react';

import { useApi } from '../../../../shared/hooks/useApi.js';
import { makeImportsApi } from '../api/imports.api.js';
import { makePeriodsApi } from '../../periods/api/periods.api.js';
import { ImportResult } from '../components/ImportResult.jsx';
import { withPeriodIds } from '../utils/journalCsv.js';
import { PageHeader } from '../../../../shared/components/layout/PageHeader.jsx';
import { ContentCard } from '../../../../shared/components/layout/ContentCard.jsx';
import { ImportDropzone } from '../../../../shared/components/data/ImportDropzone.jsx';
import { Select } from '../../../../shared/components/ui/Select.jsx';
import { Input } from '../../../../shared/components/ui/Input.jsx';
import { Textarea } from '../../../../shared/components/ui/Textarea.jsx';
import { Button } from '../../../../shared/components/ui/Button.jsx';
import { useToast } from '../../../../shared/components/ui/Toast.jsx';

export default function ImportsHub() {
  const { http } = useApi();
  const api = useMemo(() => makeImportsApi(http), [http]);
  const periodsApi = useMemo(() => makePeriodsApi(http), [http]);
  const toast = useToast();

  const [coaText, setCoaText] = useState('');
  const [journalsText, setJournalsText] = useState('');
  const [mode, setMode] = useState('check');
  const [journalKeyField, setJournalKeyField] = useState('journalKey');
  const [result, setResult] = useState(null);
  const dryRun = mode === 'check';

  const periodsQ = useQuery({ queryKey: ['periods'], queryFn: () => periodsApi.list(), staleTime: 10_000 });
  const periods = Array.isArray(periodsQ.data) ? periodsQ.data : periodsQ.data?.data ?? [];

  const outcome = {
    onSuccess: (response) => {
      const data = response?.data ?? response;
      setResult(data);
      const problems = data.errorCount || data.journals?.some((journal) => journal.status === 'error');
      if (problems) toast.error('Some rows need fixing. See the result below.');
      else toast.success(dryRun ? 'The file looks right.' : 'Import finished.');
    },
    onError: (e) => toast.error(e.response?.data?.message ?? e.message ?? 'Import failed')
  };
  const importCoa = useMutation({ mutationFn: () => api.importCoa({ csvText: coaText, dryRun }), ...outcome });
  const importJournals = useMutation({ mutationFn: (csvText) => api.importJournals({ csvText, dryRun, journalKeyField }), ...outcome });

  const startJournals = () => {
    const { csvText, unmatched } = withPeriodIds(journalsText, periods);
    if (unmatched.length) return toast.error(`Line ${unmatched[0].line}: there is no accounting period for the date "${unmatched[0].date}". Use dates like 2026-01-31.`);
    return importJournals.mutate(csvText);
  };
  const action = dryRun ? 'Check' : 'Import';

  return (
    <div className="space-y-4">
      <PageHeader title="Imports" subtitle="Bring in accounts and journals from a CSV file." />

      <ContentCard title="Settings">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <Select
            label="What to do"
            value={mode}
            onChange={(e) => setMode(e.target.value)}
            options={[
              { value: 'check', label: 'Check the file only' },
              { value: 'import', label: 'Import and save' }
            ]}
          />
          <p className="self-end text-xs text-slate-600 md:col-span-2">Check first. It shows any problems without saving anything.</p>
        </div>
      </ContentCard>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <ContentCard title="Accounts" actions={<Button leftIcon={Play} onClick={() => importCoa.mutate()} disabled={!coaText.trim()} loading={importCoa.isPending}>{action} accounts</Button>}>
          <p className="mb-3 text-xs text-slate-600">Columns: code, name, accountTypeCode (ASSET, LIABILITY, EQUITY, REVENUE or EXPENSE). Optional: parentCode, isPostable, status. Accounts you already have are skipped.</p>
          <ImportDropzone onText={setCoaText} />
          <Textarea className="mt-3" aria-label="Accounts file" rows={10} value={coaText} onChange={(e) => setCoaText(e.target.value)} placeholder="Or paste the accounts here" />
        </ContentCard>

        <ContentCard title="Journals" actions={<Button leftIcon={Play} onClick={startJournals} disabled={!journalsText.trim() || periodsQ.isLoading} loading={importJournals.isPending}>{action} journals</Button>}>
          <p className="mb-3 text-xs text-slate-600">Columns: journalKey, entryDate (2026-01-31), memo, accountCode, description, debit, credit. Lines with the same journalKey become one draft journal.</p>
          <ImportDropzone onText={setJournalsText} />
          <Textarea className="mt-3" aria-label="Journals file" rows={10} value={journalsText} onChange={(e) => setJournalsText(e.target.value)} placeholder="Or paste the journals here" />
          <Input className="mt-3" label="Column that groups lines into one journal" value={journalKeyField} onChange={(e) => setJournalKeyField(e.target.value)} />
        </ContentCard>
      </div>

      <ContentCard title="Result"><ImportResult result={result} /></ContentCard>
    </div>
  );
}
