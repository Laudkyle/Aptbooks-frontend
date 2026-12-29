import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, Play, Building2, PieChart } from 'lucide-react';

import { useApi } from '../../../shared/hooks/useApi.js';
import { makePlanningApi } from '../api/planning.api.js';
import { makePeriodsApi } from '../../accounting/periods/api/periods.api.js';
import { endpoints } from '../../../shared/api/endpoints.js';
import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { ContentCard } from '../../../shared/components/layout/ContentCard.jsx';
import { Select } from '../../../shared/components/ui/Select.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { DataTable } from '../../../shared/components/data/DataTable.jsx';
import { formatAmount } from '../../../shared/utils/formatMoney.js';
import { toOptions, NONE_OPTION } from '../../../shared/utils/options.js';
import { errorText, nameOf, reportName, rowsOf } from '../utils/rows.js';

const LONG = 60_000;
const optionsFor = (records) => [NONE_OPTION, ...toOptions(records, { valueKey: 'id', label: (record) => nameOf(record) })];

export default function ManagementReports() {
  const { http } = useApi();
  const api = useMemo(() => makePlanningApi(http), [http]);
  const periodsApi = useMemo(() => makePeriodsApi(http), [http]);
  const [params, setParams] = useSearchParams();
  const mode = reportName(params.get('report')) ? params.get('report') : 'departmental-pnl';
  const isPnl = mode === 'departmental-pnl';

  const [periodId, setPeriodId] = useState('');
  const [costCenterId, setCostCenterId] = useState('');
  const [profitCenterId, setProfitCenterId] = useState('');
  const [projectId, setProjectId] = useState('');

  const periodsQ = useQuery({ queryKey: ['periods', 'all'], queryFn: () => periodsApi.list({ limit: 500, offset: 0 }), staleTime: LONG });
  const centersQ = useQuery({ queryKey: ['reporting', 'centers', 'all-grouped'], queryFn: () => api.centers.getAllGrouped({ status: 'active' }), staleTime: LONG });
  const projectsQ = useQuery({ queryKey: ['reporting', 'projects', 'all'], queryFn: () => api.projects.list({ status: 'active', limit: 500, offset: 0 }), staleTime: LONG });
  const accountsQ = useQuery({ queryKey: ['coa', 'all'], queryFn: async () => (await http.get(endpoints.accounting.accounts.list({ includeArchived: false }))).data, staleTime: LONG });

  const centers = centersQ.data?.data ?? centersQ.data ?? {};
  const costCenters = rowsOf(centers.cost);
  const accounts = rowsOf(accountsQ.data);

  const { data, error, isFetching, isFetched, refetch } = useQuery({
    queryKey: ['reporting', 'management', mode, { periodId, costCenterId, profitCenterId, projectId }],
    enabled: false,
    queryFn: () =>
      isPnl
        ? api.management.departmentalPnl({ periodId, costCenterId: costCenterId || null, profitCenterId: profitCenterId || null, projectId: projectId || null })
        : api.management.costCenterSummary({ periodId })
  });

  const named = isPnl
    ? { header: 'Account', render: (row) => nameOf(accounts.find((account) => account.id === row.account_id), 'Unknown account') }
    : { header: 'Cost center', render: (row) => nameOf(costCenters.find((center) => center.id === row.cost_center_id), 'Unknown cost center') };
  const amount = (header, key) => ({ header, render: (row) => <span className="tabular-nums">{formatAmount(row[key] ?? 0)}</span> });
  const columns = [named, amount('Debit', 'debit_total'), amount('Credit', 'credit_total'), amount('Net', 'net_total')];
  const choose = (key) => setParams({ report: key }, { replace: true });

  return (
    <div className="space-y-4">
      <PageHeader title="Management Reports" subtitle="See what each department, center or project earned and spent." icon={BarChart3} />

      <ContentCard>
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" leftIcon={Building2} variant={isPnl ? 'primary' : 'outline'} onClick={() => choose('departmental-pnl')}>Departmental P&amp;L</Button>
            <Button size="sm" leftIcon={PieChart} variant={isPnl ? 'outline' : 'primary'} onClick={() => choose('cost-center-summary')}>Cost Center Summary</Button>
          </div>
          <Button leftIcon={Play} onClick={() => refetch()} disabled={!periodId} loading={isFetching}>Run</Button>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-4">
          <Select label="Period" value={periodId} onChange={(e) => setPeriodId(e.target.value)} options={optionsFor(rowsOf(periodsQ.data))} />
          {isPnl ? (
            <>
              <Select label="Cost center" value={costCenterId} onChange={(e) => setCostCenterId(e.target.value)} options={optionsFor(costCenters)} />
              <Select label="Profit center" value={profitCenterId} onChange={(e) => setProfitCenterId(e.target.value)} options={optionsFor(rowsOf(centers.profit))} />
              <Select label="Project" value={projectId} onChange={(e) => setProjectId(e.target.value)} options={optionsFor(rowsOf(projectsQ.data))} />
            </>
          ) : null}
        </div>

        {error ? <p className="mt-4 text-sm text-rose-600">{errorText(error, 'The report could not be run.')}</p> : null}
        <div className="mt-4">
          <DataTable
            columns={columns}
            rows={rowsOf(data)}
            loading={isFetching}
            empty={isFetched
              ? { title: 'Nothing posted', description: 'No entries in this period carry these departments or projects.' }
              : { title: 'No data yet', description: 'Choose a period, then click Run.' }}
          />
        </div>
      </ContentCard>
    </div>
  );
}
