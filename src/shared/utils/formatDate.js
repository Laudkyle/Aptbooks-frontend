/** One locale for dates and money, so every page shows them the same way. */
export const APP_LOCALE = 'en-GH';

const DATE_OPTIONS = { year: 'numeric', month: 'short', day: '2-digit' };
const DATE_TIME_OPTIONS = { ...DATE_OPTIONS, hour: '2-digit', minute: '2-digit' };

function toDate(value) {
  // A plain "2026-01-31" is a calendar date: read it as local midnight so it
  // never shifts to the day before in a time zone behind UTC.
  const plain = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value));
  if (plain) return new Date(Number(plain[1]), Number(plain[2]) - 1, Number(plain[3]));
  return new Date(value);
}

function format(value, options, empty) {
  if (value === null || value === undefined || value === '') return empty;
  const date = toDate(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString(APP_LOCALE, options);
}

export const formatDate = (value) => format(value, DATE_OPTIONS, '');
export const formatDateOrDash = (value) => format(value, DATE_OPTIONS, '—');
export const formatDateTime = (value) => format(value, DATE_TIME_OPTIONS, '');
export const formatDateTimeOrDash = (value) => format(value, DATE_TIME_OPTIONS, '—');

const ISO_VALUE = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/;
const LONG_DECIMAL = /^-?\d+\.\d{4,8}$/;

/**
 * Text for a table cell that has no formatter of its own. Database dates and
 * six-decimal numbers become readable; anything else is returned unchanged.
 */
export function cellText(value) {
  if (typeof value !== 'string') return value;
  if (ISO_VALUE.test(value)) {
    const dateOnly = value.length === 10 || /T00:00:00(\.0+)?Z?$/.test(value);
    return dateOnly ? formatDate(value.slice(0, 10)) : formatDateTime(value);
  }
  if (LONG_DECIMAL.test(value)) {
    return Number(value).toLocaleString(APP_LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 6 });
  }
  return value;
}

/** This year so far, as YYYY-MM-DD values for date inputs. */
export function yearToDate(today = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  const year = today.getFullYear();
  return { from: `${year}-01-01`, to: `${year}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}` };
}
