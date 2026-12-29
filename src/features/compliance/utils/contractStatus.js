const FROM_EVENT = { WORKFLOW_SUBMITTED: 'submitted', WORKFLOW_APPROVED: 'approved', WORKFLOW_REJECTED: 'rejected' };

/**
 * Where a revenue contract stands in approval. The contract itself only names
 * its approval document, so the document decides; without permission to read
 * that, the contract's own history does.
 */
export function contractApproval(contract, documentStatus, events = []) {
  if (documentStatus) return String(documentStatus).toLowerCase();
  if (!contract?.workflow_document_id) return 'missing';
  const latest = [...events]
    .filter((event) => FROM_EVENT[event.event_type])
    .sort((a, b) => String(b.occurred_at ?? '').localeCompare(String(a.occurred_at ?? '')))[0];
  return latest ? FROM_EVENT[latest.event_type] : 'submitted';
}
