/** Where a stock transaction is in its approval. The server keeps this in status2. */
export const stockTransactionStatus = (txn) => txn?.status2 ?? txn?.status ?? 'draft';

/** The steps the server accepts now, limited to what the user's role allows. */
export function stockTransactionActions(txn, { manage, approve, post }) {
  const status = stockTransactionStatus(txn);
  return {
    submit: manage && ['draft', 'rejected'].includes(status),
    approve: approve && status === 'submitted',
    post: post && status === 'approved',
    reverse: post && status === 'posted' && !txn.reversed_txn_id,
    void: manage && ['draft', 'rejected', 'submitted', 'approved'].includes(status)
  };
}

/** The same for a transfer request, which also can be rejected and cancelled. */
export function transferActions(status, { manage, approve, post }) {
  return {
    submit: manage && ['draft', 'rejected'].includes(status),
    approve: approve && status === 'submitted',
    post: post && status === 'approved',
    cancel: manage && ['draft', 'rejected', 'submitted', 'approved'].includes(status)
  };
}

export function stockCountActions(status, { manage, approve, post }) {
  return {
    record: manage && ['draft', 'rejected'].includes(status),
    submit: manage && ['draft', 'rejected'].includes(status),
    approve: approve && status === 'submitted',
    post: post && status === 'approved'
  };
}
