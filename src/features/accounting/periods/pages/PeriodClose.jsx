import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useApi } from '../../../../shared/hooks/useApi.js';
import { makePeriodsApi } from '../api/periods.api.js';
import { PageHeader } from '../../../../shared/components/layout/PageHeader.jsx';
import { ContentCard } from '../../../../shared/components/layout/ContentCard.jsx';
import { Button } from '../../../../shared/components/ui/Button.jsx';
import { Select } from '../../../../shared/components/ui/Select.jsx';
import { useToast } from '../../../../shared/components/ui/Toast.jsx';
import { PERMISSIONS } from '../../../../app/constants/permissions.js';
import { usePermissions } from '../../../../shared/hooks/usePermissions.js';
import { ArrowLeft, Lock } from 'lucide-react';
import { formatDateOrDash } from '../../../../shared/utils/formatDate.js';
import { codeLabel } from '../../../../shared/utils/labels.js';

function ClosePreview({ preview }) {
  const { period = {}, checks = {}, blockers = [], canClose } = preview ?? {};
  const rows = [
    ['Period', period.code],
    ['Dates', `${formatDateOrDash(period.start_date)} to ${formatDateOrDash(period.end_date)}`],
    ['Status', codeLabel(period.status)],
    ['Draft journals', checks.draftJournalsCount ?? 0],
    ['Journals waiting to be approved or posted', checks.pendingJournalsCount ?? 0],
    ['Required accruals not run', checks.missingRequiredAccruals?.length ? checks.missingRequiredAccruals.map((rule) => `${rule.code} ${rule.name}`).join(', ') : 'None'],
    ['Failed accrual runs', checks.failedAccrualRunsCount ?? 0]
  ];
  return (
    <div className="space-y-4 text-sm">
      <div className={canClose ? 'rounded-lg bg-emerald-50 p-3 text-emerald-800' : 'rounded-lg bg-amber-50 p-3 text-amber-900'}>
        {canClose ? 'This period is ready to close.' : (
          <>
            <div className="font-semibold">This period cannot be closed yet:</div>
            <ul className="mt-1 list-disc pl-5">{blockers.map((blocker) => <li key={blocker.code}>{blocker.message}</li>)}</ul>
          </>
        )}
      </div>
      <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[14rem_1fr]">
        {rows.map(([label, value]) => <React.Fragment key={label}><dt className="text-slate-500">{label}</dt><dd className="text-slate-900">{value ?? '—'}</dd></React.Fragment>)}
      </dl>
    </div>
  );
}

export default function PeriodClose() {
  const { id } = useParams();
  const { http } = useApi();
  const api = useMemo(() => makePeriodsApi(http), [http]);
  const toast = useToast();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const perms = usePermissions();

  
  const preview = useQuery({
    queryKey: ['period-close-preview', id],
    queryFn: () => api.closePreview(id),
    enabled: !!id
  });

  const [force, setForce] = useState('false');
  const [autoRunAccruals, setAutoRunAccruals] = useState('true');

  const canForce = perms.hasAny([PERMISSIONS.periodForceClose]);

  const close = useMutation({
    mutationFn: () =>
      api.close(id, {
        force: force === 'true',
        autoRunAccruals: autoRunAccruals === 'true'
      }),
    onSuccess: () => {
      toast.success('Period close executed.');
      qc.invalidateQueries({ queryKey: ['periods'] });
      navigate('/accounting/periods');
    },
    onError: (e) => toast.error(e.response?.data?.message ?? e.message ?? 'Close failed')
  });

  return (
    <div className="space-y-4">
      <PageHeader title="Close Period" subtitle="Review close preview and execute close." />

      <ContentCard title="Close preview">
        {preview.isLoading ? (
          <div className="text-sm text-slate-700">Loading preview…</div>
        ) : preview.isError ? (
          <div className="text-sm text-red-700">{preview.error?.message ?? 'Failed to load preview.'}</div>
        ) : (
          <ClosePreview preview={preview.data} />
        )}
      </ContentCard>

      <ContentCard title="Options">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <Select
            label="Auto run accruals"
            value={autoRunAccruals}
            onChange={(e) => setAutoRunAccruals(e.target.value)}
            options={[
              { value: 'true', label: 'Yes' },
              { value: 'false', label: 'No' }
            ]}
          />
          <Select
            label="Force close"
            value={force}
            onChange={(e) => setForce(e.target.value)}
            options={[
              { value: 'false', label: 'No' },
              { value: 'true', label: canForce ? 'Yes' : 'Yes (you do not have permission)' }
            ]}
          />
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button leftIcon={ArrowLeft} variant="secondary" onClick={() => window.history.back()}>Back</Button>
          <Button leftIcon={Lock} onClick={() => close.mutate()} disabled={close.isPending || (force === 'true' && !canForce)}>
            Close period
          </Button>
        </div>
      </ContentCard>
    </div>
  );
}
