import React, { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Lock, X } from 'lucide-react';

import { PERMISSIONS } from '../../../app/constants/permissions.js';
import { useApi } from '../../../shared/hooks/useApi.js';
import { usePermissions } from '../../../shared/hooks/usePermissions.js';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { Input } from '../../../shared/components/ui/Input.jsx';
import { Modal } from '../../../shared/components/ui/Modal.jsx';
import { Textarea } from '../../../shared/components/ui/Textarea.jsx';
import { useToast } from '../../../shared/components/ui/Toast.jsx';
import { makeCommerceApi } from '../api/commerce.api.js';
import { isCashAmount, shiftCloseMessage } from '../utils/shiftClose.js';
import { money } from '../pages/_commerceUi.jsx';

/** Button and window to end an open shift by counting the cash in the till. */
export function CloseShift({ shift, onClosed }) {
  const { http } = useApi();
  const api = useMemo(() => makeCommerceApi(http), [http]);
  const { can } = usePermissions();
  const qc = useQueryClient();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [counted, setCounted] = useState('');
  const [notes, setNotes] = useState('');

  const close = useMutation({
    mutationFn: () => api.shifts.close(shift.id, { closingCashAmount: counted.trim(), ...(notes.trim() ? { notes: notes.trim() } : {}) }),
    onSuccess: (data) => {
      setOpen(false);
      toast.success(shiftCloseMessage(data?.summary?.variance, money));
      qc.invalidateQueries({ queryKey: ['commerce.shifts'] });
      onClosed?.();
    },
    onError: (e) => toast.error(e?.response?.data?.message ?? e?.message ?? 'Shift could not be closed.')
  });

  if (shift.status !== 'open' || !can(PERMISSIONS.commercePosShiftClose)) return null;
  const start = () => { setCounted(''); setNotes(''); setOpen(true); };
  return (
    <>
      <Button size="sm" variant="outline" leftIcon={Lock} onClick={start}>Close shift</Button>
      <Modal
        open={open}
        title={`Close shift: ${shift.registerName || shift.registerCode || 'register'}`}
        onClose={() => !close.isPending && setOpen(false)}
        footer={(
          <div className="flex justify-end gap-2">
            <Button variant="secondary" leftIcon={X} onClick={() => setOpen(false)} disabled={close.isPending}>Cancel</Button>
            <Button leftIcon={Lock} onClick={() => close.mutate()} loading={close.isPending} disabled={!isCashAmount(counted)}>Confirm close</Button>
          </div>
        )}
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Count all the cash in the till, including the {money(shift.openingCashAmount ?? 0)} it started with. A closed shift cannot be opened again.
          </p>
          <Input label="Cash counted" inputMode="decimal" placeholder="0.00" value={counted} onChange={(e) => setCounted(e.target.value)} />
          <Textarea label="Notes (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
      </Modal>
    </>
  );
}
