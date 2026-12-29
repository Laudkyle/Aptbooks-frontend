import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

import { Button } from './Button.jsx';

const PAGE_SIZES = [25, 50, 100];
const count = (value) => Number(value).toLocaleString('en-US');

/** `total` may be left out for a list that cannot count; then `rowCount` tells whether a next page is likely. */
export function Pagination({ limit = 50, offset = 0, total, rowCount, onChange }) {
  const hasTotal = Number.isFinite(total);
  const hasNext = hasTotal ? offset + limit < total : rowCount === undefined || rowCount >= limit;
  if (hasTotal && total <= Math.min(limit, PAGE_SIZES[0])) return null;

  const last = hasTotal ? Math.min(offset + limit, total) : offset + (rowCount ?? limit);
  const go = (next) => onChange?.({ limit, offset: next });

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <div className="text-xs text-slate-600" aria-live="polite">
        Showing {count(Math.min(offset + 1, last))}–{count(last)}{hasTotal ? ` of ${count(total)}` : ''}
      </div>
      <div className="flex items-center gap-2" data-print-hide>
        <select
          aria-label="Rows per page"
          value={limit}
          onChange={(event) => onChange?.({ limit: Number(event.target.value), offset: 0 })}
          className="rounded-lg border border-border-subtle bg-white/80 px-2 py-1.5 text-xs text-slate-700"
        >
          {[...new Set([...PAGE_SIZES, limit])].sort((a, b) => a - b).map((size) => <option key={size} value={size}>{size} per page</option>)}
        </select>
        <Button leftIcon={ChevronLeft} variant="secondary" size="sm" onClick={() => go(Math.max(0, offset - limit))} disabled={offset <= 0}>
          Previous
        </Button>
        <Button rightIcon={ChevronRight} variant="secondary" size="sm" onClick={() => go(offset + limit)} disabled={!hasNext}>
          Next
        </Button>
      </div>
    </div>
  );
}
