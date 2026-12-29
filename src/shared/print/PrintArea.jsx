import React from 'react';

/**
 * Marks the part of a page that belongs on paper. Printing (the page's Print button or Ctrl+P)
 * then puts out this part alone, under the organization's name and this title.
 * - paper="report": a normal sheet, turned sideways when a table is too wide for it.
 * - paper="receipt": an 80 mm till roll, with no added heading.
 */
export function PrintArea({ title, subtitle, paper = 'report', className, children }) {
  return (
    <div data-print-area={paper} data-print-title={title} data-print-subtitle={subtitle || undefined} className={className}>
      {children}
    </div>
  );
}
