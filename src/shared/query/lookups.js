import { makeCoaApi } from '../../features/accounting/chartOfAccounts/api/coa.api.js';
import { makePartnersApi } from '../../features/business/api/partners.api.js';
import { makeInventoryApi } from '../../features/inventory/api/inventory.api.js';

/**
 * The lists that pickers offer. Every page asks for them with the same key, so
 * each is downloaded once and kept, and not once per page:
 *
 *   const customersQ = useQuery(partnersLookup(http, 'customer'));
 *
 * Saving anything marks them out of date, as it does every other query.
 */
const KEEP = 5 * 60_000;

/** Customers, vendors, or with no type every partner. */
export const partnersLookup = (http, type = '') => ({
  queryKey: ['lookups', 'partners', type],
  queryFn: () => makePartnersApi(http).list(type ? { type } : {}),
  staleTime: KEEP
});

/** Accounts of the chart that are not archived. */
export const accountsLookup = (http) => ({
  queryKey: ['lookups', 'accounts', 'active'],
  queryFn: () => makeCoaApi(http).list({ includeArchived: 'false' }),
  staleTime: KEEP
});

export const allAccountsLookup = (http) => ({
  queryKey: ['lookups', 'accounts', 'all'],
  queryFn: () => makeCoaApi(http).list({ includeArchived: 'true' }),
  staleTime: KEEP
});

export const itemsLookup = (http) => ({
  queryKey: ['lookups', 'items'],
  queryFn: () => makeInventoryApi(http).listItems(),
  staleTime: KEEP
});
