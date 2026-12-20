/* global window, document, setTimeout, clearTimeout */
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import clsx from 'clsx';

const GAP = 6;
const VIEWPORT_PADDING = 8;

/**
 * Small hover/focus tooltip. It renders into document.body so it is never clipped by
 * scrolling table containers or modals.
 *
 *   <Tooltip content="Edit"><button aria-label="Edit">…</button></Tooltip>
 */
export function Tooltip({ content, children, side = 'top', delay = 150, className }) {
  const anchorRef = useRef(null);
  const tipRef = useRef(null);
  const timer = useRef(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const id = useId();

  const show = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(true), delay);
  }, [delay]);

  const hide = useCallback(() => {
    clearTimeout(timer.current);
    setOpen(false);
    setPos(null);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') hide();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('scroll', hide, true);
    window.addEventListener('resize', hide);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', hide, true);
      window.removeEventListener('resize', hide);
    };
  }, [open, hide]);

  useLayoutEffect(() => {
    if (!open || !anchorRef.current || !tipRef.current) return;
    const a = anchorRef.current.getBoundingClientRect();
    const t = tipRef.current.getBoundingClientRect();
    let top = side === 'bottom' ? a.bottom + GAP : a.top - t.height - GAP;
    if (side !== 'bottom' && top < VIEWPORT_PADDING) top = a.bottom + GAP;
    if (side === 'bottom' && top + t.height > window.innerHeight - VIEWPORT_PADDING) top = a.top - t.height - GAP;
    let left = a.left + a.width / 2 - t.width / 2;
    left = Math.max(VIEWPORT_PADDING, Math.min(left, window.innerWidth - t.width - VIEWPORT_PADDING));
    setPos({ top, left });
  }, [open, side, content]);

  const hasContent = content !== null && content !== undefined && content !== false && content !== '';
  if (!hasContent) return children;

  return (
    <span
      ref={anchorRef}
      className="inline-flex"
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
      onClick={hide}
      aria-describedby={open ? id : undefined}
    >
      {children}
      {open && typeof document !== 'undefined'
        ? createPortal(
            <div
              ref={tipRef}
              id={id}
              role="tooltip"
              style={{ top: pos?.top ?? -9999, left: pos?.left ?? -9999 }}
              className={clsx(
                'pointer-events-none fixed z-[100] max-w-xs rounded-md bg-slate-900 px-2 py-1 text-xs font-medium text-white shadow-lg',
                className
              )}
            >
              {content}
            </div>,
            document.body
          )
        : null}
    </span>
  );
}
