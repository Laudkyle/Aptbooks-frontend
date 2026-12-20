import React from 'react';
import { Archive, Check, Stamp, Trash2, X } from 'lucide-react';
import { Modal } from './Modal.jsx';
import { Button } from './Button.jsx';

// Picks an icon from the confirm label when the caller doesn't pass one.
function defaultConfirmIcon(confirmText) {
  const text = String(confirmText || '').trim().toLowerCase();
  if (/^(delete|remove)\b/.test(text)) return Trash2;
  if (/^archive\b/.test(text)) return Archive;
  if (/^finali[sz]e\b/.test(text)) return Stamp;
  return Check;
}

export function ConfirmDialog({ open, title = 'Confirm', message, confirmText = 'Confirm', cancelText = 'Cancel', confirmIcon, onConfirm, onClose, danger }) {
  const ConfirmIcon = confirmIcon === undefined ? defaultConfirmIcon(confirmText) : confirmIcon;
  return (
    <Modal
      open={open}
      title={title}
      onClose={onClose}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" leftIcon={X} onClick={onClose}>{cancelText}</Button>
          <Button variant={danger ? 'danger' : 'primary'} leftIcon={ConfirmIcon} onClick={onConfirm}>{confirmText}</Button>
        </div>
      }
    >
      <div className="text-sm text-slate-700">{message}</div>
    </Modal>
  );
}
