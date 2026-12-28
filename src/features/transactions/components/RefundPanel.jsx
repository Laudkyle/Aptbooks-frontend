import { formatMoney } from '../../../shared/utils/formatMoney.js';
import { NextStepActions } from './NextStepActions.jsx';

/** What can still be refunded from a receipt, payment, credit note or debit note, with a button to do it. */
export function RefundPanel({ type, id, status, refund, currency, className = '' }) {
  const available = Number(refund?.available ?? 0);
  const refunded = Number(refund?.refunded ?? 0);
  if (!(available > 0) && !(refunded > 0)) return null;

  return (
    <div className={`rounded-lg border border-gray-200 bg-white p-6 shadow-sm ${className}`}>
      <h3 className="mb-4 text-base font-semibold text-gray-900">Refunds</h3>
      <div className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-gray-600">Already refunded</span>
          <span className="font-medium text-gray-900">{formatMoney(refunded, currency)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-600">Can be refunded</span>
          <span className="font-semibold text-gray-900">{formatMoney(available, currency)}</span>
        </div>
      </div>
      <NextStepActions type={type} id={id} status={status} outstanding={available} className="mt-4" />
    </div>
  );
}
