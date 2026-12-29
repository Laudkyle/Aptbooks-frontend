import React from 'react';
import { dateish, money } from '../pages/_commerceUi.jsx';

/** The receipt for a completed sale, as the customer would read it. */
export function SaleReceipt({ receipt }) {
  const sale = receipt?.sale;
  if (!sale) return null;
  return (
    <div className="mt-3 rounded-xl bg-white p-3 text-xs text-slate-600">
      <div className="font-semibold text-slate-900">{receipt.organization?.name}</div>
      <div>{receipt.receipt?.title} {receipt.receipt?.receiptNo}</div>
      <div>{dateish(receipt.receipt?.printedAt)}</div>
      <ul className="mt-2 space-y-1 border-t border-slate-100 pt-2">
        {(sale.lines ?? []).map((line) => (
          <li key={line.id ?? line.itemId} className="flex justify-between gap-3">
            <span>{line.itemName ?? line.description} × {Number(line.quantity)}</span><span>{money(line.totalAmount)}</span>
          </li>
        ))}
      </ul>
      <dl className="mt-2 space-y-1 border-t border-slate-100 pt-2">
        <div className="flex justify-between"><dt>Tax included</dt><dd>{money(sale.taxAmount ?? 0)}</dd></div>
        <div className="flex justify-between font-semibold text-slate-900"><dt>Total paid</dt><dd>{money(sale.totalAmount)}</dd></div>
      </dl>
    </div>
  );
}
