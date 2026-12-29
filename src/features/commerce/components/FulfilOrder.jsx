import React, { useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { PackageCheck, X } from 'lucide-react';

import { Button } from '../../../shared/components/ui/Button.jsx';
import { Modal } from '../../../shared/components/ui/Modal.jsx';
import { Select } from '../../../shared/components/ui/Select.jsx';
import { useToast } from '../../../shared/components/ui/Toast.jsx';
import { useApi } from '../../../shared/hooks/useApi.js';
import { makeCommerceApi } from '../api/commerce.api.js';
import { money, rowsOf } from '../pages/_commerceUi.jsx';

/**
 * Button and window that turn a paid online order into a sale. The server takes
 * the stock from the shop whose shift is open, so it needs a shift and a payment method.
 */
export function FulfilOrder({ order, onDone }) {
  const { http } = useApi();
  const api = useMemo(() => makeCommerceApi(http), [http]);
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [shiftId, setShiftId] = useState('');
  const [paymentMethodId, setPaymentMethodId] = useState('');
  const shiftsQ = useQuery({ queryKey: ['commerce.shifts', 'open'], queryFn: () => api.shifts.list({ status: 'open' }), enabled: open });
  const methodsQ = useQuery({ queryKey: ['commerce.paymentMethods'], queryFn: () => api.setup.paymentMethods(), enabled: open });
  const shifts = rowsOf(shiftsQ.data);

  const fulfil = useMutation({
    mutationFn: () => api.orders.fulfill(order.id, { shiftId, payments: [{ paymentMethodId, amount: String(order.totalAmount) }] }),
    onSuccess: () => { setOpen(false); toast.success('Order fulfilled. The sale is recorded and the stock is reduced.'); onDone?.(); },
    onError: (e) => toast.error(e?.response?.data?.message ?? e?.message ?? 'The order could not be fulfilled.')
  });

  return (
    <>
      <Button iconOnly size="sm" variant="primary" leftIcon={PackageCheck} onClick={() => setOpen(true)}>Fulfil</Button>
      <Modal
        open={open}
        title={`Fulfil order ${order.orderNo ?? ''}`}
        onClose={() => !fulfil.isPending && setOpen(false)}
        footer={(
          <div className="flex justify-end gap-2">
            <Button variant="secondary" leftIcon={X} onClick={() => setOpen(false)} disabled={fulfil.isPending}>Close</Button>
            <Button leftIcon={PackageCheck} onClick={() => fulfil.mutate()} loading={fulfil.isPending} disabled={!shiftId || !paymentMethodId}>Confirm fulfilment</Button>
          </div>
        )}
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">This records a sale of {money(order.totalAmount)} and takes the items out of the shop&apos;s stock.</p>
          <Select label="Open shift" value={shiftId} onChange={(e) => setShiftId(e.target.value)}
            options={[{ value: '', label: 'Select shift' }, ...shifts.map((s) => ({ value: s.id, label: [s.storeName, s.registerName].filter(Boolean).join(', ') || 'Open shift' }))]} />
          {shiftsQ.isSuccess && !shifts.length ? <p className="text-sm text-amber-700">No shift is open. Open one in the POS register first.</p> : null}
          <Select label="How the customer paid" value={paymentMethodId} onChange={(e) => setPaymentMethodId(e.target.value)}
            options={[{ value: '', label: 'Select payment method' }, ...rowsOf(methodsQ.data).map((m) => ({ value: m.id, label: m.name || m.code }))]} />
        </div>
      </Modal>
    </>
  );
}
