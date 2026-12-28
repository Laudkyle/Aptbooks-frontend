import { orgStore } from '../../app/store/org.store.js';

/** Used only until the organization has loaded, or when it has no currency set. */
export const FALLBACK_CURRENCY = 'GHS';

/** The base currency of the organization the user is working in. */
export function getBaseCurrency() {
  const org = orgStore.getState().currentOrg;
  return org?.base_currency_code || org?.baseCurrencyCode || FALLBACK_CURRENCY;
}
