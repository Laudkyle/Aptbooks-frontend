import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';

import { readPrefill } from '../../../shared/navigation/prefill.js';

/**
 * Hands over the invoice a page was opened from (see prefillHref) once the
 * invoice list has loaded, then drops it from the address so that closing the
 * dialog or reloading the page does not open it again.
 */
export function useSourceInvoice({ isLoading, getEntityByValue, onRecord, onMissing }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { type, id } = readPrefill(searchParams);
  const invoiceId = type === 'invoice' ? id : '';

  const handlers = useRef({});
  useEffect(() => { handlers.current = { onRecord, onMissing }; });

  const handledId = useRef('');
  useEffect(() => {
    if (!invoiceId || isLoading || handledId.current === invoiceId) return;
    handledId.current = invoiceId;
    const record = getEntityByValue(`invoice:${invoiceId}`);
    if (record) handlers.current.onRecord(record);
    else handlers.current.onMissing();
    setSearchParams((params) => { params.delete('from'); return params; }, { replace: true });
  }, [getEntityByValue, invoiceId, isLoading, setSearchParams]);
}
