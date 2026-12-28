import { formatDate } from './formatDate.js';

// Codes that do not read well with only their underscores removed.
const SPECIAL = {
  momo: 'Mobile money',
  mobile_money: 'Mobile money',
  on_balance_sheet: 'On balance sheet',
  off_balance_sheet: 'Off balance sheet',
  straight_line: 'Straight line',
  not_generated: 'Not generated yet',
  not_requested: 'Not requested yet',
};
const ACRONYMS = new Set(['vat', 'wht', 'nhil', 'getfund', 'cit', 'gra', 'tin', 'pos', 'gl', 'ar', 'ap', 'fx', 'id', 'ssnit', 'paye', 'ifrs', 'ias', 'ecl', 'api', 'pdf', 'csv', 'sku', 'evat', 'hr', 'fifo', 'lifo']);

/** Turns a stored code such as "reducing_balance" into words: "Reducing balance". */
export function codeLabel(value, empty = '—') {
  if (value === null || value === undefined || value === '') return empty;
  const code = String(value).trim();
  const known = SPECIAL[code.toLowerCase()];
  if (known) return known;
  const words = code.replace(/([a-z])([A-Z])/g, '$1 $2').split(/[\s_.-]+/).filter(Boolean).map((word) => word.toLowerCase());
  return words
    .map((word, index) => (ACRONYMS.has(word) ? word.toUpperCase() : index === 0 ? word[0].toUpperCase() + word.slice(1) : word))
    .join(' ');
}

export const statusLabel = codeLabel;

/** A stored fraction (0.075000) as a percentage: "7.5%". */
export function rateLabel(value, empty = '—') {
  if (value === null || value === undefined || value === '') return empty;
  const rate = Number(value);
  if (!Number.isFinite(rate)) return String(value);
  return `${Number((rate * 100).toFixed(4))}%`;
}

/** A number without the padding zeros the database adds: "7.500000" becomes "7.5". */
export function trimNumber(value, empty = '—') {
  if (value === null || value === undefined || value === '') return empty;
  const number = Number(value);
  return Number.isFinite(number) ? String(Number(number.toFixed(6))) : String(value);
}

/** Server-written text for people: drops record ids and spells out codes and dates. */
export function plainText(text) {
  return String(text ?? '')
    .replace(/\s*\([^()]*\bID: [0-9a-f-]{36}[^()]*\)/gi, '')
    .replace(/\s*\b[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\b/gi, '')
    .replace(/\b[a-z]+(_[a-z]+)+\b/g, (code) => code.replaceAll('_', ' '))
    .replace(/\b\d{4}-\d{2}-\d{2}\b/g, (date) => formatDate(date));
}
