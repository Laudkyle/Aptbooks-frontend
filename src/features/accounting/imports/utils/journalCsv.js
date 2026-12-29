/** Splits one CSV line, keeping commas that are inside quotes. */
function splitLine(line) {
  const cells = [];
  let cell = '';
  let quoted = false;
  for (const char of line) {
    if (char === '"') quoted = !quoted;
    if (char === ',' && !quoted) { cells.push(cell); cell = ''; } else cell += char;
  }
  return [...cells, cell].map((text) => text.trim().replace(/^"|"$/g, ''));
}

/**
 * The server wants the id of an accounting period on every journal row, which
 * nobody can type. When the file has no period column, it is added from the
 * entry date. Rows whose date is in no period are returned in `unmatched`.
 */
export function withPeriodIds(csvText, periods = []) {
  const lines = csvText.replace(/\r\n?/g, '\n').split('\n').filter((line) => line.trim());
  const header = splitLine(lines[0] ?? '');
  const dateColumn = header.findIndex((name) => ['entryDate', 'entry_date'].includes(name));
  if (header.some((name) => ['periodId', 'period_id'].includes(name)) || dateColumn < 0) return { csvText, unmatched: [] };

  const unmatched = [];
  const rows = lines.slice(1).map((line, index) => {
    const date = splitLine(line)[dateColumn] ?? '';
    const period = periods.find((entry) => date >= String(entry.start_date).slice(0, 10) && date <= String(entry.end_date).slice(0, 10));
    if (!period) unmatched.push({ line: index + 2, date });
    return `${line},${period?.id ?? ''}`;
  });
  return { csvText: [`${lines[0]},periodId`, ...rows].join('\n'), unmatched };
}
