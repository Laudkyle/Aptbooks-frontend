/**
 * Links that open a form already filled in from another record.
 *
 * The link carries only which record to copy from, never the amounts, so the
 * form always loads the current balance and still works after a page refresh.
 */
const RECORD_ID = /^([0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}|practice-[a-z0-9-]+)$/i; // tutorials use practice- ids

export function prefillHref(route, { type, id, partnerId } = {}) {
  const params = new URLSearchParams();
  if (type && id) params.set('from', `${type}:${id}`);
  else if (partnerId) params.set('partner', partnerId);
  const query = params.toString();
  return query ? `${route}?${query}` : route;
}

export function readPrefill(searchParams) {
  const [type = '', id = ''] = String(searchParams?.get('from') ?? '').split(':');
  const partnerId = searchParams?.get('partner') ?? '';
  return {
    type: RECORD_ID.test(id) ? type : '',
    id: RECORD_ID.test(id) ? id : '',
    partnerId: RECORD_ID.test(partnerId) ? partnerId : '',
  };
}
