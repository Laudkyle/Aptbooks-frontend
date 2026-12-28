import { Banknote, FileText, Receipt, ShoppingCart } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { PERMISSIONS } from '../../../app/constants/permissions.js';
import { ROUTES } from '../../../app/constants/routes.js';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { usePermissions } from '../../../shared/hooks/usePermissions.js';
import { prefillHref } from '../../../shared/navigation/prefill.js';

const ACTIONS = {
  customer: [
    { label: 'New invoice', icon: FileText, route: ROUTES.invoiceNew, permission: PERMISSIONS.transactionsInvoiceManage },
    { label: 'Receive payment', icon: Banknote, route: ROUTES.customerReceiptNew, permission: PERMISSIONS.customerReceiptManage },
    { label: 'New quotation', icon: FileText, route: ROUTES.quotationNew, permission: PERMISSIONS.quotationManage },
  ],
  vendor: [
    { label: 'New bill', icon: Receipt, route: ROUTES.billNew, permission: PERMISSIONS.transactionsBillManage },
    { label: 'Pay vendor', icon: Banknote, route: ROUTES.vendorPaymentNew, permission: PERMISSIONS.vendorPaymentManage },
    { label: 'New purchase order', icon: ShoppingCart, route: ROUTES.purchaseOrderNew, permission: PERMISSIONS.purchaseOrderManage },
  ],
};

/** Starts a transaction with this customer or vendor already chosen. */
export function PartnerQuickActions({ partner }) {
  const navigate = useNavigate();
  const { can } = usePermissions();
  if (!partner?.id || (partner.status ?? 'active') !== 'active') return null;
  const actions = (ACTIONS[partner.type] ?? []).filter((action) => can(action.permission));
  if (!actions.length) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {actions.map((action) => (
        <Button key={action.label} variant="outline" leftIcon={action.icon} onClick={() => navigate(prefillHref(action.route, { partnerId: partner.id }))}>
          {action.label}
        </Button>
      ))}
    </div>
  );
}
