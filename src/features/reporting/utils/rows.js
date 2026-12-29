/** The list inside a planning reply, which arrives as { data: [...] }. */
export function rowsOf(reply) {
  if (Array.isArray(reply)) return reply;
  if (Array.isArray(reply?.data)) return reply.data;
  if (Array.isArray(reply?.items)) return reply.items;
  return [];
}

export const errorText = (error, fallback) => error?.response?.data?.message ?? error?.message ?? fallback;

/** "5000 Cost of sales" for a record with a code and a name. */
export const nameOf = (record, fallback = 'Unknown') => [record?.code, record?.name].filter(Boolean).join(' ') || fallback;

/** Reports a saved report can point to. Each one opens on the Management Reports page. */
export const MANAGEMENT_REPORTS = [
  { key: 'departmental-pnl', label: 'Departmental P&L' },
  { key: 'cost-center-summary', label: 'Cost Center Summary' }
];
export const reportName = (key) => MANAGEMENT_REPORTS.find((report) => report.key === key)?.label;
