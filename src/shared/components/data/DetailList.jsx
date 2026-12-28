import React from 'react';
import { codeLabel } from '../../utils/labels.js';
import { cellText } from '../../utils/formatDate.js';

const isEmpty = (value) => value === null || value === undefined || value === '' || (Array.isArray(value) && !value.length);

function Value({ value }) {
  if (isEmpty(value)) return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (Array.isArray(value)) {
    return <ul className="space-y-2">{value.map((item, index) => <li key={index}><Value value={item} /></li>)}</ul>;
  }
  if (typeof value === 'object') return <DetailList data={value} />;
  return <span className="break-words">{/^[a-z]+(_[a-z]+)+$/.test(value) ? codeLabel(value) : cellText(value)}</span>;
}

/** Shows any object from the server as named rows, so nobody has to read JSON. */
export function DetailList({ data, empty = 'Nothing to show.' }) {
  const entries = Object.entries(data ?? {});
  if (!entries.length) return <span className="text-sm text-slate-500">{empty}</span>;
  return (
    <dl className="divide-y divide-slate-100 text-sm">
      {entries.map(([key, value]) => (
        <div key={key} className="grid gap-1 py-1.5 sm:grid-cols-[minmax(8rem,14rem)_minmax(0,1fr)]">
          <dt className="text-slate-500">{codeLabel(key)}</dt>
          <dd className="min-w-0 text-slate-900"><Value value={value} /></dd>
        </div>
      ))}
    </dl>
  );
}
