import { AlertCircle, Link2 } from 'lucide-react';
import { Link } from 'react-router-dom';

import { SOURCE_TYPES } from '../utils/sourcePrefill.js';

/** Says which record a new form was filled in from, with a link back to it. */
export function SourcePrefillBanner({ prefill, note }) {
  const { type, source, isLoading, isError } = prefill;
  if (!type) return null;
  const label = SOURCE_TYPES[type].label;

  if (isError) {
    return (
      <div role="alert" className="mb-6 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span>The {label} could not be loaded, so nothing was filled in. Reload the page to try again, or enter the details yourself.</span>
      </div>
    );
  }

  return (
    <div role="status" className="mb-6 flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
      <Link2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      {isLoading || !source ? (
        <span>Filling in the details from the {label}…</span>
      ) : (
        <div>
          Filled in from {label} <Link to={source.href} className="font-semibold underline">{source.number}</Link>. You can change anything before saving.
          {note ? <div className="mt-1 font-medium">{note}</div> : null}
        </div>
      )}
    </div>
  );
}
