import React, { useState } from 'react';
import { CircleX, X } from 'lucide-react';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { Modal } from '../../../shared/components/ui/Modal.jsx';
import { Textarea } from '../../../shared/components/ui/Textarea.jsx';

/** Reject button for a treasury instruction; asks for the reason the server requires. */
export function RejectInstruction({ label, onReject, loading = false }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const submit = () => {
    onReject(reason.trim());
    setOpen(false);
    setReason('');
  };
  return (
    <>
      <Button variant="danger" leftIcon={CircleX} loading={loading} onClick={() => setOpen(true)}>Reject</Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={`Reject ${label}`}
        footer={(
          <div className="flex justify-end gap-2">
            <Button variant="outline" leftIcon={X} onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="danger" leftIcon={CircleX} disabled={!reason.trim()} onClick={submit}>Reject</Button>
          </div>
        )}
      >
        <Textarea label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} required />
      </Modal>
    </>
  );
}

export function RejectionNote({ record }) {
  if (record?.status !== 'rejected' || !record.rejection_reason) return null;
  return (
    <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
      Rejected: {record.rejection_reason}
    </div>
  );
}
