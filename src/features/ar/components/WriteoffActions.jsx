import React from 'react';
import { CheckCircle2, Send, Trash2, UploadCloud, XCircle } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { PERMISSIONS } from '../../../app/constants/permissions.js';
import { usePermissions } from '../../../shared/hooks/usePermissions.js';
import { Badge } from '../../../shared/components/ui/Badge.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { confirmAction } from '../../../shared/components/ui/confirmAction.jsx';
import { useToast } from '../../../shared/components/ui/Toast.jsx';

const STATUS_TONES = { submitted: 'info', approved: 'primary', posted: 'success', rejected: 'danger' };
const STATUS_LABELS = { void: 'Voided' };

const ACTIONS = {
  submit: { label: 'Submit for approval', done: 'Write-off submitted for approval', icon: Send },
  approve: { label: 'Approve', done: 'Write-off approved', icon: CheckCircle2, confirm: 'Approve this write-off?' },
  reject: { label: 'Reject', done: 'Write-off rejected', icon: XCircle, variant: 'danger', confirm: 'Reject this write-off?' },
  post: { label: 'Post', done: 'Write-off posted', icon: UploadCloud, confirm: 'Post this write-off to the ledger?' },
  void: { label: 'Void', done: 'Write-off voided', icon: Trash2, variant: 'danger', confirm: 'Void this write-off?' }
};

function actionsFor(status, { canManage, canApprove }) {
  if (status === 'submitted') return canApprove ? ['approve', 'reject'] : [];
  if (!canManage) return [];
  if (status === 'draft' || status === 'rejected') return ['submit', 'void'];
  if (status === 'approved') return ['post', 'void'];
  if (status === 'posted') return ['void'];
  return [];
}

export function WriteoffStatus({ status = 'draft' }) {
  const label = STATUS_LABELS[status] ?? status.charAt(0).toUpperCase() + status.slice(1);
  return <Badge tone={STATUS_TONES[status] ?? 'muted'}>{label}</Badge>;
}

export function WriteoffActions({ writeoff, api }) {
  const { can } = usePermissions();
  const toast = useToast();
  const qc = useQueryClient();
  const run = useMutation({
    mutationFn: (key) => api[key](writeoff.id, {}),
    onSuccess: (_, key) => {
      toast.success(ACTIONS[key].done);
      qc.invalidateQueries({ predicate: ({ queryKey }) => String(queryKey[0]).startsWith('writeoffs') || String(queryKey[0]).startsWith('ar') });
    },
    onError: (e) => toast.error(e?.response?.data?.message ?? e?.message ?? 'The write-off could not be updated')
  });

  const start = async (key) => {
    const { confirm, label, variant } = ACTIONS[key];
    if (confirm && !(await confirmAction(confirm, { confirmText: label, danger: variant === 'danger' }))) return;
    run.mutate(key);
  };

  const keys = actionsFor(writeoff.status ?? 'draft', {
    canManage: can(PERMISSIONS.writeoffsManage),
    canApprove: can(PERMISSIONS.writeoffsApprove)
  });
  if (!keys.length) return <span className="text-xs text-slate-500">{writeoff.status === 'submitted' ? 'Waiting for approval' : '—'}</span>;

  return (
    <div className="flex items-center gap-1">
      {keys.map((key) => (
        <Button key={key} iconOnly size="sm" variant={ACTIONS[key].variant ?? 'outline'} leftIcon={ACTIONS[key].icon} loading={run.isPending && run.variables === key} onClick={() => start(key)}>
          {ACTIONS[key].label}
        </Button>
      ))}
    </div>
  );
}
