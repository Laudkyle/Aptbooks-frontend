import { APP_LOCALE, formatDate } from '../../../shared/utils/formatDate.js';
import { formatScaledInteger, toScaledInteger } from '../../../shared/finance/fixedPoint.js';

const DAY = 86_400_000;
const pad = (n) => String(n).padStart(2, '0');
const isoOf = (date) => `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
const utc = (iso) => new Date(`${iso}T00:00:00Z`);

/** The calendar day of a server date, as YYYY-MM-DD, matching the day the table shows. */
function dayOf(value) {
  const text = String(value ?? '');
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? '' : `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function isPositive(value) {
  return toScaledInteger(value, 6) > 0n;
}

/**
 * Ledger lines as the page uses them. The server sends debit and credit in the line's own currency
 * and amount_base in the organization's currency; only base amounts can be added together.
 */
export function activityLines(rows, baseCurrency) {
  return (Array.isArray(rows) ? rows : []).map((row, index) => {
    const currency = String(row.currency_code || baseCurrency).toUpperCase();
    const isDebit = isPositive(row.debit);
    const isCredit = isPositive(row.credit);
    const entered = isDebit ? row.debit : isCredit ? row.credit : '0';
    const base = row.amount_base ?? entered;
    return {
      key: row.journal_id ? `${row.journal_id}:${row.line_no}` : String(index),
      journalId: row.journal_id,
      entryNo: row.entry_no ?? '—',
      day: dayOf(row.entry_date),
      description: row.description || '',
      debit: isDebit ? base : '0',
      credit: isCredit ? base : '0',
      foreign: currency === baseCurrency ? null : { currency, amount: entered }
    };
  });
}

/** Keeps the lines that contain every word typed: entry number, description, date or amount. */
export function searchActivity(lines, search) {
  const words = String(search ?? '').toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return lines;
  return lines.filter((line) => {
    const amounts = [line.debit, line.credit, line.foreign?.amount]
      .filter((amount) => amount && isPositive(amount))
      .map((amount) => formatScaledInteger(toScaledInteger(amount, 2), 2));
    const text = [line.entryNo, line.description, line.day, formatDate(line.day), line.foreign?.currency, ...amounts].join(' ').toLowerCase();
    return words.every((word) => text.includes(word) || (/^\d[\d,]*(\.\d*)?$/.test(word) && text.includes(word.replaceAll(',', ''))));
  });
}

function grainFor(first, last) {
  const days = (utc(last) - utc(first)) / DAY + 1;
  if (days <= 31) return 'day';
  if (days <= 120) return 'week';
  return days <= 366 * 3 ? 'month' : 'year';
}

function startOf(day, grain) {
  if (grain === 'day') return day;
  if (grain === 'month') return `${day.slice(0, 7)}-01`;
  if (grain === 'year') return `${day.slice(0, 4)}-01-01`;
  const date = utc(day);
  return isoOf(new Date(date.getTime() - ((date.getUTCDay() + 6) % 7) * DAY)); // Monday
}

function next(start, grain) {
  const date = utc(start);
  if (grain === 'day') date.setUTCDate(date.getUTCDate() + 1);
  else if (grain === 'week') date.setUTCDate(date.getUTCDate() + 7);
  else if (grain === 'month') date.setUTCMonth(date.getUTCMonth() + 1);
  else date.setUTCFullYear(date.getUTCFullYear() + 1);
  return isoOf(date);
}

function labelsOf(start, grain) {
  const show = (options) => new Intl.DateTimeFormat(APP_LOCALE, { ...options, timeZone: 'UTC' }).format(utc(start));
  if (grain === 'year') return { label: start.slice(0, 4), title: start.slice(0, 4) };
  if (grain === 'month') return { label: show({ month: 'short', year: '2-digit' }), title: show({ month: 'long', year: 'numeric' }) };
  return { label: show({ day: 'numeric', month: 'short' }), title: `${grain === 'week' ? 'Week of ' : ''}${formatDate(start)}` };
}

/**
 * Totals, a debit and credit series, and the largest lines. `lines` is what the search left;
 * `allLines` sets the time axis, so the chart does not jump about while the user types.
 */
export function activityAnalytics(lines, allLines = lines) {
  const cents = (value) => toScaledInteger(value, 2);
  const text = (units) => formatScaledInteger(units, 2);
  const days = allLines.map((line) => line.day).filter(Boolean).sort();
  const grain = days.length ? grainFor(days[0], days[days.length - 1]) : 'day';
  const buckets = new Map();
  if (days.length) {
    const last = startOf(days[days.length - 1], grain);
    for (let start = startOf(days[0], grain); start <= last; start = next(start, grain)) {
      buckets.set(start, { start, ...labelsOf(start, grain), debit: 0n, credit: 0n });
    }
  }

  let debit = 0n;
  let credit = 0n;
  for (const line of lines) {
    const lineDebit = cents(line.debit);
    const lineCredit = cents(line.credit);
    debit += lineDebit;
    credit += lineCredit;
    const bucket = line.day ? buckets.get(startOf(line.day, grain)) : null;
    if (bucket) {
      bucket.debit += lineDebit;
      bucket.credit += lineCredit;
    }
  }

  const size = (line) => cents(line.debit) + cents(line.credit);
  const net = debit - credit;
  return {
    grain,
    debit: text(debit),
    credit: text(credit),
    net: text(net < 0n ? -net : net),
    netSide: net === 0n ? '' : net > 0n ? 'debit' : 'credit',
    lineCount: lines.length,
    journalCount: new Set(lines.map((line) => line.journalId ?? line.key)).size,
    series: [...buckets.values()].map((bucket) => ({ ...bucket, debit: text(bucket.debit), credit: text(bucket.credit) })),
    largest: [...lines].sort((a, b) => (size(a) === size(b) ? 0 : size(a) > size(b) ? -1 : 1)).slice(0, 5)
  };
}
