import React from 'react';
import { useQuery } from '@tanstack/react-query';

import { useApi } from '../../../shared/hooks/useApi.js';
import { endpoints } from '../../../shared/api/endpoints.js';
import { DataTable } from '../../../shared/components/data/DataTable.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { Modal } from '../../../shared/components/ui/Modal.jsx';
import { Select } from '../../../shared/components/ui/Select.jsx';
import { formatAmount } from '../../../shared/utils/formatMoney.js';
import { toOptions } from '../../../shared/utils/options.js';
import { nameOf, rowsOf } from '../utils/rows.js';

const amount = (header, key) => ({ header, render: (row) => <span className="tabular-nums">{formatAmount(row[key] ?? 0)}</span> });

/** The figures of one saved report run. Choosing another period runs it again. */
export function SavedReportResult({ report, output, running, onPeriod, onClose }) {
  const { http } = useApi();
  const open = Boolean(report);
  const periodsQ = useQuery({ queryKey: ['periods', 'all'], queryFn: async () => (await http.get(endpoints.accounting.periods.list, { params: { limit: 500, offset: 0 } })).data, staleTime: 60_000, enabled: open });

  const byCenter = output?.templateKey === 'cost-center-summary';
  const columns = [
    { header: byCenter ? 'Cost center' : 'Account', render: (row) => nameOf(row, byCenter ? 'Unknown cost center' : 'Unknown account') },
    amount('Debit', 'debit_total'), amount('Credit', 'credit_total'), amount('Net', 'net_total')
  ];
  const used = output?.period;
  const periods = rowsOf(periodsQ.data);
  const choices = !used || periods.some((period) => period.id === used.id) ? periods : [used, ...periods];

  return (
    <Modal open={open} onClose={onClose} title={report?.name || 'Report'} footer={<div className="flex justify-end"><Button variant="outline" onClick={onClose}>Close</Button></div>}>
      <div className="space-y-4">
        <Select label="Period" value={used?.id ?? ''} disabled={running} onChange={(e) => onPeriod(e.target.value)} options={toOptions(choices, { valueKey: 'id', label: (period) => nameOf(period) })} />
        <DataTable columns={columns} rows={output?.rows ?? []} loading={running} empty={{ title: 'Nothing posted', description: 'No entries in this period carry these departments or projects.' }} />
      </div>
    </Modal>
  );
}
