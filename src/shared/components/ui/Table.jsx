import React from 'react';
import clsx from 'clsx';

import { cellText } from '../../utils/formatDate.js';
import { codeLabel } from '../../utils/labels.js';
import { Pagination } from './Pagination.jsx';

function renderCell(col, row) {
  if (typeof col.render === 'function') return col.render(row);
  if (typeof col.cell === 'function') return col.cell({ row: { original: row } });
  const key = col.att ?? col.accessorKey;
  if (!key) return undefined;
  // Some lists come back from the server as warehouse_name, others as warehouseName.
  const value = row?.[key] ?? row?.[key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`)];
  return key === 'status' && typeof value === 'string' ? codeLabel(value) : value;
}

export function Table({ className, children, columns, rows, keyField = 'id', onRowClick, pager }) {
  // Two modes:
  // 1) Declarative: provide <THead> / <TBody> children
  // 2) Convenience: provide columns + rows
  const hasConvenience = Array.isArray(columns) && Array.isArray(rows);
  const table = (
    <div className={clsx('w-full overflow-x-auto', className)}>
      <table className="w-full border-collapse text-sm">
        {hasConvenience ? (
          <>
            <THead>
              <tr>
                {columns.map((col, colIndex) => (
                  <TH key={`${col.key ?? col.header}-${colIndex}`}>{col.header}</TH>
                ))}
              </tr>
            </THead>
            <TBody>
              {rows.map((r, index) => {
                const key = r?.[keyField] ?? `${index}-${JSON.stringify(r)}`;
                const clickable = typeof onRowClick === 'function';
                return (
                  <tr
                    key={key}
                    onClick={clickable ? () => onRowClick(r) : undefined}
                    className={clsx(
                      'transition-colors',
                      clickable && 'cursor-pointer hover:bg-slate-900/5'
                    )}
                  >
                    {columns.map((col, colIndex) => (
                      <TD key={`${col.key ?? col.header}-${colIndex}`} className={col.className}>
                        {renderCell(col, r)}
                      </TD>
                    ))}
                  </tr>
                );
              })}
            </TBody>
          </>
        ) : (
          children
        )}
      </table>
    </div>
  );
  return pager ? <>{table}<Pagination {...pager} /></> : table;
}

export function THead({ children }) {
  return (
    <thead className="sticky top-0 z-10 bg-white/80 text-slate-700 backdrop-blur supports-[backdrop-filter]:bg-white/60">
      {children}
    </thead>
  );
}

export function TBody({ children }) {
  return <tbody className="divide-y divide-slate-100">{children}</tbody>;
}

export function TH({ className, children, ...props }) {
  return (
    <th
      className={clsx(
        'px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500',
        className
      )}
      {...props}
    >
      {children}
    </th>
  );
}

export function TD({ className, children, ...props }) {
  return (
    <td className={clsx('px-4 py-3 align-top text-slate-800', className)} {...props}>
      {cellText(children)}
    </td>
  );
}
