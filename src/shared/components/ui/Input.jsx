import React from 'react';
import clsx from 'clsx';
import { Search } from 'lucide-react';
import { clearValidationErrorForField, getValidationErrorForField, subscribeValidationErrors } from '../../forms/validationStore.js';

function inferFieldKey({ fieldKey, name, id, label, placeholder }) {
  return fieldKey || name || id || label || placeholder || '';
}

// A field reads as a search bar when it is type="search", or its label, placeholder, name or id
// mentions "search", or its label or placeholder starts with "Filter by".
function isSearchField({ type, placeholder, name, id, label }) {
  if (type === 'search') return true;
  const text = (value) => (typeof value === 'string' ? value : '');
  if (/\bsearch/i.test(`${text(label)} ${text(placeholder)} ${text(name)} ${text(id)}`)) return true;
  return /^\s*filter by\b/i.test(text(label)) || /^\s*filter by\b/i.test(text(placeholder));
}

const iconClass = 'pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400';

export const Input = React.forwardRef(function Input(
  { className, label, error, onChange, name, id, fieldKey, placeholder, leftIcon, rightIcon: RightIcon, helperText, ...props },
  ref
) {
  const resolvedFieldKey = inferFieldKey({ fieldKey, name, id, label, placeholder });
  const [, forceUpdate] = React.useReducer((x) => x + 1, 0);

  React.useEffect(() => subscribeValidationErrors(() => forceUpdate()), []);

  const serverError = error || getValidationErrorForField(resolvedFieldKey);

  // Search fields get a magnifier automatically. Pass leftIcon={null} to opt out, or any icon component to override.
  const LeftIcon = leftIcon === undefined ? (isSearchField({ type: props.type, placeholder, name, id, label }) ? Search : null) : leftIcon;
  const hasIcons = Boolean(LeftIcon || RightIcon);

  const field = (
    <input
      ref={ref}
      id={id}
      name={name || undefined}
      data-field-key={resolvedFieldKey || undefined}
      data-validation-managed="react"
      aria-invalid={serverError ? 'true' : undefined}
      className={clsx(
        'w-full rounded-xl border border-border-subtle bg-white/80 px-3 py-2 text-sm shadow-sm placeholder:text-slate-400 focus:border-brand-light focus:ring-2 focus:ring-brand-light/40 focus:ring-offset-2 focus:ring-offset-bg-main',
        serverError && 'border-red-300 focus:border-red-400 focus:ring-red-200',
        LeftIcon && 'pl-9',
        RightIcon && 'pr-9',
        className
      )}
      placeholder={placeholder}
      onChange={(event) => {
        if (resolvedFieldKey) clearValidationErrorForField(resolvedFieldKey);
        onChange?.(event);
      }}
      {...props}
    />
  );

  return (
    <label className="block">
      {label ? <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span> : null}
      {hasIcons ? (
        <span className="relative block">
          {LeftIcon ? <LeftIcon aria-hidden="true" className={clsx(iconClass, 'left-3')} /> : null}
          {field}
          {RightIcon ? <RightIcon aria-hidden="true" className={clsx(iconClass, 'right-3')} /> : null}
        </span>
      ) : (
        field
      )}
      {serverError ? <span className="mt-1 block text-xs text-red-600">{serverError}</span> : null}
      {helperText && !serverError ? <span className="mt-1 block text-xs text-slate-500">{helperText}</span> : null}
    </label>
  );
});
