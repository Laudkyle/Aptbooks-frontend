import React from 'react';
import { CheckCircle2, FolderCheck, PlayCircle, Trash2 } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { PERMISSIONS } from '../../../app/constants/permissions.js';
import { usePermissions } from '../../../shared/hooks/usePermissions.js';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { confirmAction } from '../../../shared/components/ui/confirmAction.jsx';
import { useToast } from '../../../shared/components/ui/Toast.jsx';

function RecordActions({ actions, permission }) {
  const { can } = usePermissions();
  const toast = useToast();
  const qc = useQueryClient();
  const run = useMutation({
    mutationFn: ({ run: send }) => send(),
    onSuccess: (_, { done }) => {
      toast.success(done);
      return qc.invalidateQueries();
    },
    onError: (e) => toast.error(e?.response?.data?.message ?? e?.message ?? 'The change could not be saved')
  });
  if (!actions.length || !can(permission)) return '—';

  const start = async (action) => {
    if (action.confirm && !(await confirmAction(action.confirm, { confirmText: action.label, danger: action.variant === 'danger' }))) return;
    run.mutate(action);
  };
  return (
    <div className="flex gap-2">
      {actions.map((action) => (
        <Button key={action.label} iconOnly size="sm" variant={action.variant ?? 'outline'} leftIcon={action.icon} disabled={run.isPending} loading={run.isPending && run.variables?.label === action.label} onClick={() => start(action)}>
          {action.label}
        </Button>
      ))}
    </div>
  );
}

export function DisputeActions({ dispute, api }) {
  const actions = (dispute.status ?? 'open') === 'open' ? [
    { label: 'Resolve', icon: CheckCircle2, done: 'Dispute resolved', confirm: 'Resolve this dispute? The invoice goes back into collections if it is still unpaid.', run: () => api.resolve(dispute.id, {}) },
    { label: 'Void', icon: Trash2, variant: 'danger', done: 'Dispute voided', confirm: 'Void this dispute? Use this when it was logged by mistake.', run: () => api.void(dispute.id) }
  ] : [];
  return <RecordActions actions={actions} permission={PERMISSIONS.disputesManage} />;
}

const CASE_ACTIONS = {
  in_progress: { label: 'Start work', icon: PlayCircle, done: 'Case is now in progress' },
  resolved: { label: 'Mark resolved', icon: CheckCircle2, done: 'Case resolved' },
  closed: { label: 'Close case', icon: FolderCheck, done: 'Case closed' }
};
const NEXT_CASE_STATUS = { open: ['in_progress', 'resolved'], in_progress: ['resolved'], resolved: ['closed'] };

export function CaseActions({ record, api }) {
  const actions = (NEXT_CASE_STATUS[record.status ?? 'open'] ?? [])
    .map((status) => ({ ...CASE_ACTIONS[status], run: () => api.updateCase(record.id, { status }) }));
  return <RecordActions actions={actions} permission={PERMISSIONS.collectionsManage} />;
}
