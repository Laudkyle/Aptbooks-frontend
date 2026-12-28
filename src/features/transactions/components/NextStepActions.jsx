import { AlertTriangle, BadgeDollarSign, Banknote, CalendarClock, FileText, PackageCheck, Plus, Receipt, RotateCcw, ShoppingCart, Undo2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { PERMISSIONS } from '../../../app/constants/permissions.js';
import { ROUTES } from '../../../app/constants/routes.js';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { usePermissions } from '../../../shared/hooks/usePermissions.js';
import { prefillHref } from '../../../shared/navigation/prefill.js';

const ISSUED = ['issued'];
const SETTLED_OR_ISSUED = ['issued', 'paid'];
const invoiceStep = { label: 'Create Invoice', icon: FileText, route: ROUTES.invoiceNew, permission: PERMISSIONS.transactionsInvoiceManage, statuses: ISSUED };
const billStep = { label: 'Create Bill', icon: Receipt, route: ROUTES.billNew, permission: PERMISSIONS.transactionsBillManage, statuses: ISSUED };
const returnStep = { label: 'Record Return', icon: RotateCcw, route: ROUTES.returnNew, permission: PERMISSIONS.returnManage, statuses: ISSUED };
const refundStep = (label, status) => ({ label, icon: Undo2, route: ROUTES.refundNew, permission: PERMISSIONS.refundManage, statuses: [status], needsBalance: true });

// The first step for each record is the usual one and gets the solid button.
const STEPS = {
  invoice: [
    { label: 'Receive Payment', netLabel: 'Receive Net Payment', icon: Banknote, route: ROUTES.customerReceiptNew, permission: PERMISSIONS.customerReceiptManage, statuses: ISSUED, needsBalance: true },
    { label: 'New Credit Note', icon: Plus, route: ROUTES.creditNoteNew, permission: PERMISSIONS.creditNoteManage, statuses: SETTLED_OR_ISSUED },
    { label: 'Set Up Payment Plan', icon: CalendarClock, route: ROUTES.arPaymentPlans, permission: PERMISSIONS.paymentPlansManage, statuses: ISSUED, needsBalance: true },
    { label: 'Raise Dispute', icon: AlertTriangle, route: ROUTES.arDisputes, permission: PERMISSIONS.disputesManage, statuses: SETTLED_OR_ISSUED },
    { label: 'Write Off Balance', icon: BadgeDollarSign, route: ROUTES.arWriteoffs, permission: PERMISSIONS.writeoffsManage, statuses: ISSUED, needsBalance: true },
  ],
  bill: [
    { label: 'Pay Vendor', netLabel: 'Pay Net Amount', icon: Banknote, route: ROUTES.vendorPaymentNew, permission: PERMISSIONS.vendorPaymentManage, statuses: ISSUED, needsBalance: true },
    { label: 'New Debit Note', icon: Plus, route: ROUTES.debitNoteNew, permission: PERMISSIONS.debitNoteManage, statuses: SETTLED_OR_ISSUED },
  ],
  quotation: [
    { label: 'Create Sales Order', icon: ShoppingCart, route: ROUTES.salesOrderNew, permission: PERMISSIONS.salesOrderManage, statuses: ISSUED },
    invoiceStep,
  ],
  salesOrder: [invoiceStep, returnStep],
  purchaseRequisition: [
    { label: 'Create Purchase Order', icon: ShoppingCart, route: ROUTES.purchaseOrderNew, permission: PERMISSIONS.purchaseOrderManage, statuses: ISSUED },
  ],
  purchaseOrder: [
    { label: 'Receive Goods', icon: PackageCheck, route: ROUTES.goodsReceiptNew, permission: PERMISSIONS.goodsReceiptManage, statuses: ISSUED },
    billStep,
    returnStep,
  ],
  goodsReceipt: [{ ...billStep, statuses: ['posted'] }],
  customerReceipt: [refundStep('Refund Customer', 'posted')],
  creditNote: [refundStep('Refund Customer', 'issued')],
  vendorPayment: [refundStep('Record Vendor Refund', 'posted')],
  debitNote: [refundStep('Record Vendor Refund', 'issued')],
};

function blockedReason(step, type, status, outstanding) {
  if (!step.statuses.includes(status)) return status === 'paid' ? `This ${type} is fully settled` : `Issue the ${type} first`;
  if (step.needsBalance && !(outstanding > 0)) return `Nothing is outstanding on this ${type}`;
  return '';
}

/**
 * Buttons that carry a record into the next form, already filled in.
 * Invoices and bills show a step that is not possible yet, with the reason as a
 * tooltip. Order-type documents show their steps only once they are issued or posted.
 */
export function NextStepActions({ type, id, status, outstanding = 0, hasWithholding = false, title, className = '' }) {
  const navigate = useNavigate();
  const { can } = usePermissions();
  const showsBlocked = type === 'invoice' || type === 'bill';
  const steps = (STEPS[type] ?? [])
    .map((step, index) => ({ ...step, isMain: index === 0, reason: blockedReason(step, type, status, outstanding) }))
    .filter((step) => can(step.permission) && (showsBlocked ? step.isMain || status !== 'voided' : !step.reason));
  if (!steps.length) return null;

  return (
    <div className={className}>
      {title ? <h3 className="mb-4 text-base font-semibold text-gray-900">{title}</h3> : null}
      <div className="grid gap-2">
        {steps.map((step) => (
          <Button
            key={step.label}
            leftIcon={step.icon}
            variant={step.isMain ? 'primary' : 'outline'}
            disabled={Boolean(step.reason)}
            tooltip={step.reason || undefined}
            onClick={() => navigate(prefillHref(step.route, { type, id }))}
            className={step.isMain ? 'w-full bg-green-600 hover:bg-green-700' : 'w-full border-gray-300'}
          >
            {hasWithholding && step.netLabel ? step.netLabel : step.label}
          </Button>
        ))}
      </div>
    </div>
  );
}
