import React, { useCallback, useSyncExternalStore } from 'react';
import { ConfirmDialog } from './ConfirmDialog.jsx';

let request = null;
const listeners = new Set();

function setRequest(next) {
  request = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// "Delete this grade?" gives a red "Delete" button, "Approve this version?" an "Approve" button.
function labelFrom(message) {
  const [, verb] = /^(Delete|Remove|Archive|Submit|Approve|Apply|Rebuild|Finali[sz]e|Void)\b/i.exec(message) ?? [];
  return verb ? verb[0].toUpperCase() + verb.slice(1) : 'Confirm';
}

/**
 * Ask for confirmation in the app's own dialog instead of the browser's.
 * Resolves to true when the person confirms and false when they back out:
 *   if (await confirmAction('Delete this grade?')) remove.mutate(id);
 */
export function confirmAction(message, { title, confirmText = labelFrom(message), danger = /^(delete|remove|void)/i.test(confirmText) } = {}) {
  request?.resolve(false);
  return new Promise((resolve) => {
    setRequest({ message, title: title ?? (confirmText === 'Confirm' ? 'Please confirm' : confirmText), confirmText, danger, resolve });
  });
}

/** Renders the open confirmation. Mounted once, in AppProviders. */
export function ConfirmHost() {
  const current = useSyncExternalStore(subscribe, () => request, () => null);
  const settle = useCallback((answer) => {
    const pending = request;
    setRequest(null);
    pending?.resolve(answer);
  }, []);
  const onClose = useCallback(() => settle(false), [settle]);
  const onConfirm = useCallback(() => settle(true), [settle]);

  return (
    <ConfirmDialog
      open={Boolean(current)}
      title={current?.title}
      message={current?.message}
      confirmText={current?.confirmText}
      danger={current?.danger}
      onConfirm={onConfirm}
      onClose={onClose}
    />
  );
}
