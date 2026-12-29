import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import clsx from 'clsx';

import { matchOptions } from '../../utils/options.js';

const MOST_SHOWN = 100;
const LIST_HEIGHT = 288;

/** Where the list goes: under the field, or above it when there is no room below. */
function placeBy(field) {
  const box = field.getBoundingClientRect();
  const below = window.innerHeight - box.bottom;
  const above = below < LIST_HEIGHT && box.top > below;
  return {
    left: box.left,
    width: Math.max(box.width, 240),
    maxHeight: Math.min(LIST_HEIGHT, (above ? box.top : below) - 12),
    ...(above ? { bottom: window.innerHeight - box.top + 4 } : { top: box.bottom + 4 })
  };
}

/**
 * A select for long lists: type part of a code or a name to find an option.
 * `onChange` gets { target: { value, name } }, the part of a select's event the pages read.
 * With `onSearch` the page finds the options for the text typed, for a list too long to hold.
 */
export function SearchSelect({ options, value, onChange, onSearch, name, className, disabled, placeholder, onBlur, onKeyDown, ...props }) {
  const listId = useId();
  const field = useRef(null);
  const list = useRef(null);
  const [text, setText] = useState(null); // null: not searching, the field shows the chosen option
  const [place, setPlace] = useState(null); // null: closed
  const [active, setActive] = useState(0);

  const lastChosen = useRef(null);
  const isChosen = (option) => String(option?.value) === String(value ?? '');

  // A search by the page can leave the chosen option out of the list.
  const chosen = options.find(isChosen) ?? (isChosen(lastChosen.current) ? lastChosen.current : undefined);
  const found = useMemo(() => {
    if (!place) return [];
    return onSearch ? options : matchOptions(options, text);
  }, [options, text, place, onSearch]);
  const shown = found.slice(0, MOST_SHOWN);

  const open = () => {
    if (disabled) return;
    setPlace(placeBy(field.current));
    setActive(Math.max(0, options.slice(0, MOST_SHOWN).indexOf(chosen)));
  };
  const close = () => {
    if (text !== null) onSearch?.('');
    setPlace(null);
    setText(null);
  };
  const choose = (option) => {
    lastChosen.current = option;
    close();
    if (String(option.value) !== String(value ?? '')) onChange?.({ target: { value: String(option.value), name } });
  };

  useEffect(() => {
    if (!place) return undefined;
    const follow = (event) => {
      if (!list.current?.contains(event.target)) setPlace(placeBy(field.current));
    };
    window.addEventListener('scroll', follow, true);
    window.addEventListener('resize', follow);
    return () => {
      window.removeEventListener('scroll', follow, true);
      window.removeEventListener('resize', follow);
    };
  }, [Boolean(place)]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [active, place]);

  const press = (event) => {
    onKeyDown?.(event);
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!place) open();
      else setActive((at) => Math.min(Math.max(at + (event.key === 'ArrowDown' ? 1 : -1), 0), shown.length - 1));
    } else if (event.key === 'Enter' && place) {
      event.preventDefault();
      if (shown[active]) choose(shown[active]);
    } else if (event.key === 'Escape' && place) {
      // Closes the list only, not the window the field is in.
      event.nativeEvent.stopImmediatePropagation();
      close();
    }
  };

  return (
    <>
      <input
        {...props}
        ref={field}
        name={name}
        type="text"
        role="combobox"
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={Boolean(place)}
        aria-controls={listId}
        aria-activedescendant={place && shown[active] ? `${listId}-${active}` : undefined}
        disabled={disabled}
        className={className}
        placeholder={text === null ? placeholder : chosen?.label ?? 'Type to search'}
        value={text ?? chosen?.label ?? ''}
        onFocus={(event) => event.target.select()}
        onClick={() => { if (!place) open(); }}
        onChange={(event) => {
          setText(event.target.value);
          onSearch?.(event.target.value);
          setActive(0);
          if (!place) setPlace(placeBy(field.current));
        }}
        onKeyDown={press}
        onBlur={(event) => { close(); onBlur?.(event); }}
      />
      {place ? createPortal(
        <ul
          ref={list}
          id={listId}
          role="listbox"
          style={place}
          // Keeps the field focused, so that a click on an option or the scroll bar does not close the list first.
          onMouseDown={(event) => event.preventDefault()}
          className="fixed z-[60] overflow-y-auto rounded-xl border border-border-subtle bg-white p-1 text-sm shadow-lift"
        >
          {shown.map((option, index) => (
            <li
              key={option.value}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              onClick={(event) => { event.preventDefault(); choose(option); }}
              className={clsx('cursor-pointer rounded-lg px-3 py-2 text-slate-700', index === active ? 'bg-slate-100' : 'hover:bg-slate-50')}
            >
              {option.label}
            </li>
          ))}
          {!shown.length ? <li className="px-3 py-2 text-slate-500">Nothing matches.</li> : null}
          {found.length > shown.length ? <li className="px-3 py-2 text-xs text-slate-500">{found.length - shown.length} more. Type to narrow the list.</li> : null}
        </ul>,
        document.body
      ) : null}
    </>
  );
}
