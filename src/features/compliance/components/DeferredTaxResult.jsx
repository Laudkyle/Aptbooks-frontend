import React from 'react';
import { useQuery } from '@tanstack/react-query';

import { qk } from '../../../shared/query/keys.js';
import { formatMoney } from '../../../shared/utils/formatMoney.js';
import { rateLabel } from '../../../shared/utils/labels.js';

/** The figures one deferred tax calculation came to. */
export function DeferredTaxResult({ api, runId }) {
  const { data: run } = useQuery({ queryKey: qk.ias12DeferredTaxRun(runId), queryFn: () => api.getDeferredTaxRun(runId), enabled: !!runId });
  const balances = run?.balances;
  if (!runId || !run) return null;
  if (!balances) return <div className="mt-4 text-sm text-slate-500">A newer calculation has replaced the figures of this one.</div>;

  const expense = Number(balances.deferred_tax_expense) || 0;
  const figures = [
    ['Tax rate used', rateLabel(run.effective_rate)],
    ['Deferred tax asset', formatMoney(balances.closing_dta)],
    ['Deferred tax liability', formatMoney(balances.closing_dtl)],
    [expense < 0 ? 'Tax income for the period' : 'Tax expense for the period', formatMoney(Math.abs(expense))]
  ];
  return (
    <div className="mt-4 grid gap-3 md:grid-cols-4">
      {figures.map(([label, value]) => (
        <div key={label} className="rounded-xl border border-border-subtle p-4">
          <div className="text-sm text-slate-500">{label}</div>
          <div className="mt-1 text-lg font-semibold text-slate-900">{value}</div>
        </div>
      ))}
    </div>
  );
}
