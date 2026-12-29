import { downloadBlob } from './fileDownload.js';

function cell(value) {
  let text = value === null || value === undefined ? '' : String(value);
  // A spreadsheet runs text that starts like a formula. Plain negative numbers stay numbers.
  if (/^[=+\-@\t\r]/.test(text) && !/^-?\d+(\.\d+)?$/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** `columns` is a list of [heading, (row) => value]. */
export function toCsv(columns, rows) {
  return [columns.map(([heading]) => heading), ...rows.map((row) => columns.map(([, value]) => value(row)))]
    .map((line) => line.map(cell).join(','))
    .join('\r\n');
}

/** The mark in front tells Excel that the file is UTF-8. */
export function downloadCsv(filename, columns, rows) {
  downloadBlob(new Blob(['\uFEFF', toCsv(columns, rows)], { type: 'text/csv;charset=utf-8' }), filename);
}
