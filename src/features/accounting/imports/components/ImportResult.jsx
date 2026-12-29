import React from 'react';

import { Badge } from '../../../../shared/components/ui/Badge.jsx';

const count = (number, noun) => `${number} ${noun}${number === 1 ? '' : 's'}`;

function summaryOf({ dryRun, created, errors, journals }) {
  const problems = journals ? journals.filter((journal) => journal.status === 'error').length : errors.length;
  const good = journals ? count(journals.length - problems, 'journal') : count(created.length, 'account');
  const outcome = dryRun ? `${good} ready to import. Nothing has been saved yet.` : `${good} ${journals ? 'saved as drafts' : 'added'}.`;
  return problems ? `${outcome} ${count(problems, 'problem')} to fix.` : outcome;
}

/** What an import did, or would do, in words. */
export function ImportResult({ result }) {
  if (!result) return <div className="text-sm text-slate-700">Check or import a file to see the result here.</div>;
  const rows = result.journals
    ? result.journals.map((journal) => ({
      key: journal.journalKey, name: `Journal ${journal.journalKey}`, problem: journal.errors?.join('. '),
      detail: journal.journal ? count(journal.journal.lines.length, 'line') : 'Saved as a draft'
    }))
    : [
      ...result.created.map((account) => ({ key: account.code, name: [account.code, account.name].filter(Boolean).join(' - '), detail: result.dryRun ? 'New account' : 'Added' })),
      ...result.errors.map((error) => ({ key: `line-${error.line}`, name: `Line ${error.line}${error.code ? ` (${error.code})` : ''}`, problem: error.message }))
    ];
  return (
    <div className="space-y-3">
      <p className="text-sm font-medium text-slate-900">{summaryOf(result)}</p>
      <ul className="max-h-96 divide-y divide-border-subtle overflow-auto rounded-lg border border-border-subtle">
        {rows.map((row) => (
          <li key={row.key} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
            <span className="text-slate-900">{row.name}</span>
            {row.problem ? <Badge tone="danger">{row.problem}</Badge> : <span className="text-slate-600">{row.detail}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
