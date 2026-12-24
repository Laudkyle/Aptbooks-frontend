import React from 'react';

function textOf(children) {
  if (children == null || typeof children === 'boolean') return '';
  if (Array.isArray(children)) return children.map(textOf).join('');
  if (typeof children === 'string' || typeof children === 'number') return String(children);
  return '';
}

/**
 * A one-line value (usually an amount) that shrinks to fit the width it is given,
 * whatever the font or text size setting, instead of spilling out of its card.
 * It never grows past the `size` it would normally have (a Tailwind text size name).
 * The wrapper is a CSS size container; index.css lets flex items that hold one grow so it has room.
 */
export function FitText({ as: Tag = 'div', size = '2xl', className = '', title, children, charWidth = 0.64 }) {
  const text = textOf(children);
  const chars = Math.max(6, text.length);
  return (
    <Tag className={`fit-text min-w-0 ${className}`} style={{ containerType: 'inline-size' }} title={title ?? (text || undefined)}>
      <span className="block truncate whitespace-nowrap" style={{ fontSize: `min(var(--text-${size}), calc(100cqi / ${(chars * charWidth).toFixed(2)}))` }}>
        {children}
      </span>
    </Tag>
  );
}
