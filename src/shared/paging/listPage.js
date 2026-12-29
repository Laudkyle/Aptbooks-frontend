/** The rows of a list reply, whichever of the server's shapes it came in. */
export function rowsOf(reply) {
  if (Array.isArray(reply)) return Array.isArray(reply.data) && !reply.length ? reply.data : reply;
  for (const key of ['data', 'items', 'rows']) {
    if (Array.isArray(reply?.[key])) return reply[key];
    if (Array.isArray(reply?.data?.[key])) return reply.data[key];
  }
  return [];
}

export const statusOf = (row) => row?.status ?? row?.workflow_state_code ?? row?.status2 ?? 'draft';

/** An http client whose list requests ask for one page. The server answers with the totals in a header. */
export function pagedHttp(http, { limit, offset, search, status }) {
  const page = { page_size: limit, page_offset: offset };
  if (search) page.page_search = search;
  if (status) page.page_status = status;
  const client = {
    paging: null,
    get: async (url, config = {}) => {
      const reply = await http.get(url, { ...config, params: { ...config.params, ...page } });
      const header = reply.headers?.['x-paging'];
      if (header) client.paging = JSON.parse(header);
      return reply;
    }
  };
  return client;
}

/**
 * The same page, search, status and counts worked out here, for a reply that came
 * whole: a tutorial's sample records, or a server that does not page yet.
 */
export function localPage(rows, { limit, offset, search, status }) {
  const text = String(search || '').toLowerCase();
  const found = text ? rows.filter((row) => Object.values(row ?? {}).join(' ').toLowerCase().includes(text)) : rows;
  const counts = { all: rows.length };
  rows.forEach((row) => { counts[statusOf(row)] = (counts[statusOf(row)] ?? 0) + 1; });
  const matching = status ? found.filter((row) => statusOf(row) === status) : found;
  return { rows: matching.slice(offset, offset + limit), total: matching.length, counts };
}

/** Reads one page of a list. `list` gets an http client and returns the list's reply. */
export async function readPage(http, list, page) {
  const client = pagedHttp(http, page);
  const rows = rowsOf(await list(client));
  if (!client.paging) return localPage(rows, page);
  return { rows, total: client.paging.total, counts: client.paging.counts ?? {} };
}

/** Reads every record that matches, a page at a time, for an export. */
export async function readAllPages(http, list, { search, status } = {}) {
  const all = [];
  for (;;) {
    const page = await readPage(http, list, { limit: 200, offset: all.length, search, status });
    all.push(...page.rows);
    if (!page.rows.length || all.length >= page.total) return all;
  }
}
