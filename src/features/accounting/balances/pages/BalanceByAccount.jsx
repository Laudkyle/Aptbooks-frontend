import React, { useDeferredValue, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChartColumn, X } from 'lucide-react';
import { useApi } from '../../../../shared/hooks/useApi.js';
import { makeBalancesApi } from '../api/balances.api.js';
import { activityAnalytics, activityLines, searchActivity } from '../accountActivity.logic.mjs';
import { AccountActivityAnalytics } from '../components/AccountActivityAnalytics.jsx';
import { PageHeader } from '../../../../shared/components/layout/PageHeader.jsx';
import { ContentCard } from '../../../../shared/components/layout/ContentCard.jsx';
import { FilterBar } from '../../../../shared/components/data/FilterBar.jsx';
import { AccountSelect } from '../../../../shared/components/forms/AccountSelect.jsx';
import { Button } from '../../../../shared/components/ui/Button.jsx';
import { Input } from '../../../../shared/components/ui/Input.jsx';
import { Table, THead, TBody, TH, TD } from '../../../../shared/components/ui/Table.jsx';

import { Link } from 'react-router-dom';
import { ROUTES } from '../../../../app/constants/routes.js';
import { uiStore } from '../../../../app/store/ui.store.js';
import { getBaseCurrency } from '../../../../shared/utils/baseCurrency.js';
import { formatDateOrDash } from '../../../../shared/utils/formatDate.js';
import { formatMoney } from '../../../../shared/utils/formatMoney.js';
import { useLocalPage } from '../../../../shared/paging/useLocalPage.js';

function Amount({ value, foreign }) {
  return (
    <>
      {formatMoney(value)}
      {foreign && Number(value) ? <div className="text-xs text-slate-500">{formatMoney(foreign.amount, foreign.currency)}</div> : null}
    </>
  );
}

export default function BalanceByAccount() {
  const { http } = useApi();
  const api = useMemo(() => makeBalancesApi(http), [http]);
  const showAnalytics = uiStore((s) => s.accountActivityAnalytics);
  const setShowAnalytics = uiStore((s) => s.setAccountActivityAnalytics);

  const [accountId, setAccountId] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);

  const ready = !!accountId && !!from && !!to;
  const q = useQuery({
    queryKey: ['accountActivity', { accountId, from, to }],
    queryFn: () => api.accountActivity({ accountId, from, to }),
    enabled: ready
  });

  const baseCurrency = getBaseCurrency();
  const lines = useMemo(() => activityLines(q.data?.data ?? q.data, baseCurrency), [q.data, baseCurrency]);
  const found = useMemo(() => searchActivity(lines, deferredSearch), [lines, deferredSearch]);
  const { rows: shown, pager } = useLocalPage(found, 100);
  const analytics = useMemo(() => (showAnalytics && found.length ? activityAnalytics(found, lines) : null), [showAnalytics, found, lines]);
  const searching = deferredSearch.trim() !== '';

  return (
    <div className="space-y-4">
      <PageHeader
        title="Account Activity"
        subtitle="Ledger activity for a single account within a date range."
        actions={(
          <Button leftIcon={ChartColumn} variant="secondary" aria-pressed={showAnalytics} onClick={() => setShowAnalytics(!showAnalytics)}>
            {showAnalytics ? 'Hide analytics' : 'Show analytics'}
          </Button>
        )}
      />
      <FilterBar>
        <AccountSelect label="Account" value={accountId} onChange={(e) => setAccountId(e.target.value)} allowEmpty />
        <Input label="From" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        <Input label="To" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        <Input label="Search" type="search" className="sm:min-w-72" placeholder="Entry, description, date or amount" value={search} onChange={(e) => setSearch(e.target.value)} />
      </FilterBar>

      {ready && analytics ? <AccountActivityAnalytics analytics={analytics} /> : null}

      <ContentCard
        title="Activity"
        actions={ready && searching && lines.length ? <span className="text-sm text-slate-600" role="status">{found.length} of {lines.length} lines</span> : null}
      >
        {!ready ? (
          <div className="text-sm text-slate-700">Select account and date range to load results.</div>
        ) : q.isLoading ? (
          <div className="text-sm text-slate-700">Loading…</div>
        ) : q.isError ? (
          <div className="text-sm text-red-700">{q.error?.message ?? 'Failed to load activity.'}</div>
        ) : !lines.length ? (
          <div className="text-sm text-slate-700">No activity on this account between these dates.</div>
        ) : !found.length ? (
          <div className="flex flex-wrap items-center gap-3 text-sm text-slate-700">
            Nothing matches “{deferredSearch.trim()}”.
            <Button leftIcon={X} variant="secondary" size="sm" onClick={() => setSearch('')}>Clear search</Button>
          </div>
        ) : (
          <div className="overflow-auto">
            <Table pager={pager}>
              <THead>
                <tr>
                  <TH>Date</TH>
                  <TH>Entry</TH>
                  <TH>Description</TH>
                  <TH className="text-right">Debit</TH>
                  <TH className="text-right">Credit</TH>
                </tr>
              </THead>
              <TBody>
                {shown.map((line) => (
                  <tr key={line.key}>
                    <TD>{formatDateOrDash(line.day)}</TD>
                    <TD>{line.journalId ? <Link className="text-brand-primary hover:underline" to={ROUTES.accountingJournalDetail(line.journalId)}>{line.entryNo}</Link> : line.entryNo}</TD>
                    <TD>{line.description || '—'}</TD>
                    <TD className="text-right tabular-nums"><Amount value={line.debit} foreign={line.foreign} /></TD>
                    <TD className="text-right tabular-nums"><Amount value={line.credit} foreign={line.foreign} /></TD>
                  </tr>
                ))}
              </TBody>
            </Table>
          </div>
        )}
      </ContentCard>
    </div>
  );
}
