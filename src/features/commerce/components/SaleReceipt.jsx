import React from 'react';
import { dateish, money } from '../pages/_commerceUi.jsx';
import { PrintArea } from '../../../shared/print/PrintArea.jsx';

function Line({ label, children, strong = false }) {
  return (
    <div className={`flex justify-between gap-3 ${strong ? 'text-sm font-semibold text-slate-900' : ''}`}>
      <dt>{label}</dt><dd className="whitespace-nowrap">{children}</dd>
    </div>
  );
}

/** The receipt for a completed sale, as the customer would read it. Printing puts out this alone, on till-roll paper. */
export function SaleReceipt({ receipt }) {
  const sale = receipt?.sale;
  if (!sale) return null;
  const place = [sale.storeName, sale.registerName].filter(Boolean).join(' · ');
  const discount = Number(sale.discountAmount ?? 0);
  return (
    <PrintArea paper="receipt" title={`Receipt ${receipt.receipt?.receiptNo ?? ''}`.trim()} className="mt-3 rounded-xl bg-white p-3 text-xs text-slate-600">
      <div className="text-center">
        <div className="text-sm font-semibold text-slate-900">{receipt.organization?.name}</div>
        {place ? <div>{place}</div> : null}
        <div>{receipt.receipt?.title} {receipt.receipt?.receiptNo}</div>
        <div>{dateish(receipt.receipt?.printedAt)}</div>
        {sale.customerName ? <div>Customer: {sale.customerName}</div> : null}
      </div>
      <ul className="mt-2 space-y-1 border-t border-dashed border-slate-300 pt-2">
        {(sale.lines ?? []).map((line) => (
          <li key={line.id ?? line.itemId} className="flex justify-between gap-3">
            <span>{line.itemName ?? line.description} × {Number(line.quantity)}</span><span className="whitespace-nowrap">{money(line.totalAmount)}</span>
          </li>
        ))}
      </ul>
      <dl className="mt-2 space-y-1 border-t border-dashed border-slate-300 pt-2">
        {discount ? <Line label="Discount">{money(sale.discountAmount)}</Line> : null}
        <Line label="Tax included">{money(sale.taxAmount ?? 0)}</Line>
        <Line label="Total paid" strong>{money(sale.totalAmount)}</Line>
        {(sale.payments ?? []).map((payment) => (
          <Line key={payment.id} label={payment.paymentMethodName ?? payment.paymentMethodCode ?? 'Payment'}>{money(payment.amount)}</Line>
        ))}
      </dl>
      <div className="mt-3 text-center">Thank you</div>
    </PrintArea>
  );
}
