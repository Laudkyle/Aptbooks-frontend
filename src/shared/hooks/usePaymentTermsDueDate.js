import { useEffect, useMemo, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';

import { makePaymentConfigApi } from '../../features/business/api/paymentConfig.api.js';
import { normalizeRows } from '../tax/frontendTax.js';
import { dueDateFromTerms } from '../utils/dueDate.js';
import { useApi } from './useApi.js';

/**
 * Fills an empty due date from the chosen partner's payment terms. It runs once
 * per partner, so a due date the user clears or changes stays that way.
 */
export function usePaymentTermsDueDate({ partner, date, dueDate, enabled = true, onDueDate }) {
  const { http } = useApi();
  const api = useMemo(() => makePaymentConfigApi(http), [http]);
  const termsId = partner?.payment_terms_id ?? partner?.paymentTermsId ?? null;
  const termsQuery = useQuery({
    queryKey: ['paymentTerms.select'],
    queryFn: () => api.listPaymentTerms(),
    staleTime: 60_000,
    enabled: Boolean(enabled && termsId),
  });

  const handledPartner = useRef('');
  useEffect(() => {
    if (!enabled || !partner?.id || !termsQuery.data || handledPartner.current === partner.id) return;
    handledPartner.current = partner.id;
    const terms = normalizeRows(termsQuery.data).find((row) => String(row.id) === String(termsId));
    const next = dueDate ? '' : dueDateFromTerms(date, terms?.net_days ?? terms?.netDays);
    if (next) onDueDate(next);
  }, [enabled, partner, termsId, termsQuery.data, date, dueDate, onDueDate]);
}
