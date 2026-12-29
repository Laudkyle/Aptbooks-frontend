import { useCallback, useEffect, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { useApi } from '../hooks/useApi.js';
import { useDebouncedValue } from '../hooks/useDebouncedValue.js';
import { readAllPages, readPage } from './listPage.js';

export const DEFAULT_PAGE_SIZE = 50;

/**
 * One page of a list, searched, filtered and counted by the server.
 *
 *   const { rows, isLoading, counts, pager } = usePagedList({
 *     queryKey: qk.invoices(),
 *     list: (http) => makeInvoicesApi(http).list({ customerId }),
 *     search, status
 *   });
 *   <DataTable rows={rows} pager={pager} ... />
 *
 * Everything `list` depends on belongs in queryKey: changing it, the search or
 * the status goes back to the first page.
 */
export function usePagedList({ queryKey, list, search = '', status = '', enabled = true, pageSize = DEFAULT_PAGE_SIZE, ...options }) {
  const { http } = useApi();
  const [limit, setLimit] = useState(pageSize);
  const text = useDebouncedValue(search.trim(), 300);
  const filters = { search: text, status: status === 'all' ? '' : status };

  const listKey = JSON.stringify([queryKey, filters, limit]);
  const [position, setPosition] = useState({ listKey, offset: 0 });
  const offset = position.listKey === listKey ? position.offset : 0;

  const page = { limit, offset, ...filters };
  const query = useQuery({
    ...options,
    queryKey: [...queryKey, page],
    queryFn: () => readPage(http, list, page),
    placeholderData: keepPreviousData,
    enabled
  });

  const total = query.data?.total ?? 0;
  const goTo = useCallback((next) => setPosition({ listKey, offset: next }), [listKey]);

  // The last record of the last page was removed: step back to a page that has some.
  const isPastEnd = !query.isPlaceholderData && total > 0 && offset >= total;
  useEffect(() => {
    if (isPastEnd) goTo(Math.floor((total - 1) / limit) * limit);
  }, [isPastEnd, goTo, total, limit]);

  return {
    ...query,
    rows: query.data?.rows ?? [],
    counts: query.data?.counts ?? {},
    total,
    readAll: () => readAllPages(http, list, filters),
    pager: {
      limit,
      offset,
      total,
      onChange: (next) => (next.limit === limit ? goTo(next.offset) : setLimit(next.limit))
    }
  };
}
