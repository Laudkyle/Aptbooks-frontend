import { endpoints } from '../api/endpoints.js';
import { byId, accountList, currency, documentRoutes, get, id, isoDay, now, partners } from './sampleData.js';
import { button } from './tutorialEngine.js';

/*
 * Sample orders, receipts, returns, refunds and advances. They share one server
 * shape: { header, lines, detail_meta }.
 */

const FINAL = {
  quotations: 'issue', salesOrders: 'issue', purchaseRequisitions: 'issue', purchaseOrders: 'issue',
  goodsReceipts: 'post', pettyCash: 'post', advances: 'post', returns: 'post', refunds: 'post'
};

const named = (prefix, accountId) => {
  const account = byId(accountList, accountId);
  return account ? { [`${prefix}_id`]: account.id, [`${prefix}_code`]: account.code, [`${prefix}_name`]: account.name } : {};
};

/** Turns what the form sent, or a sample draft in the same shape, into the server's reply. */
function present(number, key, sent, state) {
  const lines = (sent.lines ?? []).map((line, index) => {
    const total = Number(line.quantity) * Number(line.unitPrice);
    const account = byId(accountList, line.accountId);
    return {
      id: id(`${key}-line-${index}`), line_no: index + 1, description: line.description, quantity: line.quantity, unit_price: line.unitPrice,
      line_total: total, ...named('account', line.accountId), account: account ? { type: account.account_type_code } : undefined
    };
  });
  const total = lines.length ? lines.reduce((sum, line) => sum + line.line_total, 0) : Number(sent.amountTotal ?? 0);
  return {
    header: {
      ...state, id: id(key), document_no: number, document_date: sent.date ?? isoDay(), due_date: sent.dueDate ?? null, amount_total: total,
      currency_code: currency(), memo: sent.memo ?? '', reference: sent.reference ?? '', created_at: now(),
      counterparty_partner_id: sent.partnerId ?? null, partner_name: byId(partners, sent.partnerId)?.name,
      source_document_id: sent.sourceDocumentId ?? null, ...named('cash_account', sent.cashAccountId), ...named('primary_account', sent.primaryAccountId)
    },
    lines,
    detail_meta: { workflow: state, totals: { subtotal: total, tax_total: 0, total }, stats: { line_count: lines.length }, timeline: {} }
  };
}

/**
 * Routes for one kind of order-type document. Pass `existing` when the document
 * is already in the list at the start; it takes the same fields as the form.
 */
export function operationalRoutes(module, { key, number, existing, startAt, approval }) {
  const paths = endpoints.modules.transactions[module];
  const flow = documentRoutes({
    paths, documentId: id(key), last: FINAL[module], startAt, approval,
    present: (body, state) => present(number, key, body ?? existing ?? {}, state)
  });
  return [...flow, get(paths.list(), () => (existing ? [flow[1].reply().header] : []))];
}

/** The steps from draft to issued or posted. `what` is the document in words, e.g. "the quotation". */
export function approvalSteps({ what, final, needs, finalCaption }) {
  return [
    { do: 'click', find: button('Submit for Approval'), caption: `Send ${what} for approval.` },
    { do: 'click', find: button('Confirm'), caption: 'Confirm to send it.' },
    { do: 'click', find: button('Approve'), caption: 'The approver opens it and clicks Approve.' },
    { do: 'click', find: button('Confirm'), caption: 'Confirm the approval.' },
    { do: 'click', find: button(final), needs, caption: finalCaption },
    { do: 'click', find: button('Confirm'), caption: 'Confirm to finish.' }
  ];
}

/** Issues or posts a document that needs no approval, for the second document of a tutorial. */
export const finishSteps = ({ final, needs, caption, confirmCaption }) => [
  { do: 'click', find: button(final), needs, caption },
  { do: 'click', find: button('Confirm'), caption: confirmCaption }
];
