import { useEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';

import { endpoints } from '../../../shared/api/endpoints.js';
import { useApi } from '../../../shared/hooks/useApi.js';
import { readPrefill } from '../../../shared/navigation/prefill.js';
import { describeSource } from '../utils/sourcePrefill.js';

const transactions = endpoints.modules.transactions;
const SOURCE_ENDPOINTS = {
  invoice: transactions.invoices,
  bill: transactions.bills,
  quotation: transactions.quotations,
  salesOrder: transactions.salesOrders,
  purchaseRequisition: transactions.purchaseRequisitions,
  purchaseOrder: transactions.purchaseOrders,
  goodsReceipt: transactions.goodsReceipts,
  customerReceipt: transactions.customerReceipts,
  vendorPayment: transactions.vendorPayments,
  creditNote: transactions.creditNotes,
  debitNote: transactions.debitNotes,
};

/**
 * Loads the record a new form was opened from (see prefillHref) and hands it to
 * `onApply` once. After that the form belongs to the user: nothing they change
 * is overwritten by a later refetch.
 *
 * onApply receives { type, detail, partnerId, today }. `detail` is null when the
 * form was opened from a customer or vendor rather than from a document.
 */
export function useSourcePrefill({ accepts = [], enabled = true, onApply }) {
  const [searchParams] = useSearchParams();
  const { type, id, partnerId } = useMemo(() => readPrefill(searchParams), [searchParams]);
  const { http } = useApi();
  const hasSource = enabled && accepts.includes(type);

  const query = useQuery({
    queryKey: ['form-prefill', type, id],
    queryFn: async () => {
      const { data } = await http.get(SOURCE_ENDPOINTS[type].detail(id));
      return data?.data ?? data;
    },
    enabled: hasSource,
    // Always read the balance afresh when a form opens, and only then.
    gcTime: 0,
    staleTime: Infinity,
  });

  const applyRef = useRef(onApply);
  useEffect(() => { applyRef.current = onApply; });

  const appliedKey = useRef('');
  const detail = hasSource ? query.data ?? null : null;
  useEffect(() => {
    const key = detail ? `${type}:${id}` : !hasSource && enabled && partnerId ? `partner:${partnerId}` : '';
    if (!key || appliedKey.current === key) return;
    appliedKey.current = key;
    applyRef.current({ type, detail, partnerId, today: new Date().toISOString().slice(0, 10) });
  }, [detail, enabled, hasSource, id, partnerId, type]);

  return {
    type: hasSource ? type : '',
    detail,
    source: useMemo(() => describeSource(type, detail), [type, detail]),
    isLoading: hasSource && query.isLoading,
    isError: hasSource && query.isError,
  };
}
