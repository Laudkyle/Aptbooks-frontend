import { useEffect, useMemo, useState } from 'react';

const day = (value) => String(value ?? '').slice(0, 10);
const startOf = (period) => day(period?.start_date ?? period?.startDate);
const endOf = (period) => day(period?.end_date ?? period?.endDate);

/** The shortest accounting period that contains the date (YYYY-MM-DD). */
export function findPeriodForDate(periods, date) {
  if (!date) return null;
  return (periods ?? [])
    .filter((period) => startOf(period) <= date && date <= endOf(period))
    .sort((a, b) => startOf(b).localeCompare(startOf(a)) || endOf(a).localeCompare(endOf(b)))[0] ?? null;
}

function localToday() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/**
 * Statements are drawn up per accounting period, so the date box and the period
 * list drive one selection: a date picks the period it falls in, and the
 * heading always shows the end date the figures really run to.
 */
export function useStatementPeriod(periods) {
  const [periodId, setPeriodId] = useState('');
  const [selectedDate, setSelectedDate] = useState(localToday);

  useEffect(() => {
    if (periodId || !periods?.length) return;
    const current = findPeriodForDate(periods, selectedDate);
    if (current) setPeriodId(current.id);
    // Only the first load picks a period on its own.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [periods]);

  const period = useMemo(() => (periods ?? []).find((item) => item.id === periodId) ?? null, [periods, periodId]);

  const choosePeriod = (id) => {
    setPeriodId(id);
    const next = (periods ?? []).find((item) => item.id === id);
    if (next) setSelectedDate(endOf(next));
  };

  const chooseDate = (date) => {
    setSelectedDate(date);
    if (date) setPeriodId(findPeriodForDate(periods, date)?.id ?? '');
  };

  return { periodId, choosePeriod, selectedDate, chooseDate, periodEnd: period ? endOf(period) : '' };
}
