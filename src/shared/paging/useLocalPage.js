import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';

import { PRINT_DONE, PRINT_START } from '../print/printEvents.js';
import { DEFAULT_PAGE_SIZE } from './usePagedList.js';

/**
 * Shows a report's rows a page at a time. The report keeps all of them for its
 * totals and its export, and a print shows every row.
 */
export function useLocalPage(rows, pageSize = DEFAULT_PAGE_SIZE) {
  const [page, setPage] = useState({ limit: pageSize, offset: 0 });
  const [isPrinting, setIsPrinting] = useState(false);

  useEffect(() => {
    // The print sheet is copied right after this event, so the rows must be on the page by then.
    const start = () => flushSync(() => setIsPrinting(true));
    const done = () => setIsPrinting(false);
    window.addEventListener(PRINT_START, start);
    window.addEventListener(PRINT_DONE, done);
    return () => {
      window.removeEventListener(PRINT_START, start);
      window.removeEventListener(PRINT_DONE, done);
    };
  }, []);

  const total = rows.length;
  const offset = page.offset < total ? page.offset : 0;
  if (isPrinting) return { rows, pager: null };
  return { rows: rows.slice(offset, offset + page.limit), pager: { limit: page.limit, offset, total, onChange: setPage } };
}
