export function dueDateFromTerms(date, netDays) {
  const start = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || netDays == null || !Number.isFinite(Number(netDays))) return '';
  start.setUTCDate(start.getUTCDate() + Number(netDays));
  return start.toISOString().slice(0, 10);
}
