import React, { useMemo, useState } from 'react';
import { Calculator } from 'lucide-react';

import { makeAssetsApi } from '../api/assets.api.js';

import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { ContentCard } from '../../../shared/components/layout/ContentCard.jsx';
import { FilterBar } from '../../../shared/components/data/FilterBar.jsx';
import { DataTable } from '../../../shared/components/data/DataTable.jsx';
import { Input } from '../../../shared/components/ui/Input.jsx';
import { usePagedList } from '../../../shared/paging/usePagedList.js';

export default function DepreciationRuns() {
  const [q, setQ] = useState('');

  const { rows, isLoading, error, pager } = usePagedList({
    queryKey: ['assets', 'depreciation', 'schedules'],
    list: (client) => makeAssetsApi(client).listSchedules(),
    search: q
  });

  const columns = useMemo(
    () => [
      { header: 'Asset', render: (r) => <div><div className="font-medium text-brand-deep">{r.asset_code || r.asset_name || '—'}</div>{r.asset_code && r.asset_name ? <div className="text-xs text-slate-500">{r.asset_name}</div> : null}</div> },
      { header: 'Method', render: (r) => <span className="text-sm text-slate-700">{r.method ?? 'straight_line'}</span> },
      { header: 'Useful Life (months)', render: (r) => <span className="text-sm text-slate-700">{r.usefulLifeMonths ?? r.useful_life_months ?? '—'}</span> },
      { header: 'Status', render: (r) => <span className="text-xs text-slate-500">{r.status ?? 'active'}</span> }
    ],
    []
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Depreciation"
        subtitle="Maintain depreciation schedules and run period-end depreciation."
        icon={Calculator}
      />

      <ContentCard>
        <FilterBar
          left={
            <div className="grid gap-3 md:grid-cols-3">
              <Input value={q} onChange={(e) => setQ(e.target.value)} label="Search" placeholder="Search by asset code, name or component…" />
              <div className="hidden md:block" />
              <div className="hidden md:block" />
            </div>
          }
          right={<div className="text-xs text-slate-500">{error ? <span className="text-red-600">{String(error?.message ?? 'Failed to load')}</span> : null}</div>}
        />

        <div className="mt-3">
          <DataTable
            columns={columns}
            rows={rows}
            pager={pager}
            isLoading={isLoading}
            empty={{
              title: 'No schedules found',
              description: 'Create depreciation schedules for fixed assets to enable automated period-end runs.'
            }}
          />
        </div>
      </ContentCard>
    </div>
  );
}
