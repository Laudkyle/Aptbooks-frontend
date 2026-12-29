import React from 'react';
import clsx from 'clsx';
import { Loader2 } from 'lucide-react';
import { Tooltip } from './Tooltip.jsx';

const variants = {
  primary:
    'bg-brand-primary text-white hover:bg-brand-light shadow-sm shadow-brand-primary/20 ring-1 ring-brand-primary/20',
  outline:
    'border border-border-subtle bg-white/70 text-slate-900 hover:bg-slate-900/5 shadow-sm',
  ghost: 'bg-transparent text-slate-900 hover:bg-slate-900/5',
  subtle: 'bg-slate-900/5 text-slate-900 hover:bg-slate-900/10',
  danger: 'bg-red-600 text-white hover:bg-red-700 shadow-sm shadow-red-500/20 ring-1 ring-red-500/20'
};

// Lighter treatments for icon-only buttons (e.g. table row actions), keeping each variant's meaning.
const iconOnlyVariants = {
  primary: 'bg-transparent text-brand-primary hover:bg-brand-primary/10',
  outline: 'border border-border-subtle bg-white/70 text-slate-700 hover:bg-slate-900/5 hover:text-slate-900',
  ghost: 'bg-transparent text-slate-600 hover:bg-slate-900/5 hover:text-slate-900',
  subtle: 'bg-slate-900/5 text-slate-700 hover:bg-slate-900/10',
  danger: 'bg-transparent text-red-600 hover:bg-red-50 hover:text-red-700'
};

const sizes = {
  sm: 'h-9 px-3 text-sm rounded-xl',
  md: 'h-10 px-4 text-sm rounded-xl',
  lg: 'h-11 px-5 text-sm rounded-2xl'
};

const iconOnlySizes = {
  sm: 'h-8 w-8 p-0 rounded-lg',
  md: 'h-9 w-9 p-0 rounded-xl',
  lg: 'h-10 w-10 p-0 rounded-xl'
};

const variantAliases = {
  secondary: 'outline',
  brand: 'primary'
};

const baseClass =
  'flex flex-row items-center justify-center gap-2 font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-light/30 disabled:cursor-not-allowed disabled:opacity-60';

function textOf(node) {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  return '';
}

/**
 * Button.
 * - leftIcon / rightIcon: lucide icon components shown beside the label.
 * - iconOnly: shows just the icon; the children (or `tooltip`) become the hover tooltip and accessible name.
 * - tooltip: hover/focus tooltip text for any button.
 */
export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  leftIcon: LeftIcon,
  rightIcon: RightIcon,
  iconOnly = false,
  tooltip,
  className,
  asChild = false,
  children,
  ...props
}) {
  const normalizedVariant = variantAliases[variant] ?? variant;
  const isDisabled = disabled || loading;
  const hasChildren = children !== null && children !== undefined && children !== false && children !== '';
  // Icons passed as children are block-level SVGs (Tailwind preflight), so lay them out inline next to the text.
  const hasElementChild = React.Children.toArray(children).some((child) => React.isValidElement(child));

  if (iconOnly) {
    const Icon = LeftIcon || RightIcon;
    const label = tooltip ?? (Icon ? children : undefined);
    const labelText = textOf(label).trim();
    const button = (
      <button
        type="button"
        disabled={isDisabled}
        aria-label={props['aria-label'] ?? (labelText || undefined)}
        className={clsx(
          baseClass,
          iconOnlyVariants[normalizedVariant] ?? iconOnlyVariants.primary,
          iconOnlySizes[size] ?? iconOnlySizes.md,
          'shrink-0',
          className
        )}
        {...props}
      >
        {loading ? (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
        ) : Icon ? (
          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <span className="inline-flex items-center justify-center">{children}</span>
        )}
      </button>
    );
    return <Tooltip content={label}>{button}</Tooltip>;
  }

  // asChild renders the given element (usually a Link) with the button's look, so the whole surface is clickable.
  if (asChild && React.isValidElement(children)) {
    return React.cloneElement(
      children,
      { ...props, 'data-print-hide': '', className: clsx(baseClass, variants[normalizedVariant] ?? variants.primary, sizes[size] ?? sizes.md, className, children.props.className) },
      LeftIcon ? <LeftIcon className="h-4 w-4 shrink-0" aria-hidden="true" /> : null,
      <span className="truncate">{children.props.children}</span>
    );
  }

  const button = (
    <button
      disabled={isDisabled}
      className={clsx(baseClass, variants[normalizedVariant] ?? variants.primary, sizes[size] ?? sizes.md, className)}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" /> : LeftIcon ? <LeftIcon className="h-4 w-4 shrink-0" aria-hidden="true" /> : null}
      {hasChildren ? (
        <span className={hasElementChild ? 'inline-flex min-w-0 items-center gap-2' : 'truncate'}>{children}</span>
      ) : null}
      {!loading && RightIcon ? <RightIcon className="h-4 w-4 shrink-0" aria-hidden="true" /> : null}
    </button>
  );

  return tooltip ? <Tooltip content={tooltip}>{button}</Tooltip> : button;
}
