export function asArray(maybe) {
  if (!maybe) return [];
  if (Array.isArray(maybe)) return maybe;
  if (Array.isArray(maybe.items)) return maybe.items;
  if (Array.isArray(maybe.data)) return maybe.data;
  if (Array.isArray(maybe.rows)) return maybe.rows;
  return [];
}

export function toOptions(list, { valueKey = 'id', label = (x) => x?.name ?? x?.code ?? x?.id } = {}) {
  return asArray(list).map((x) => ({ value: String(x?.[valueKey] ?? ''), label: String(label(x) ?? '') })).filter((o)=>o.value);
}

export const NONE_OPTION = { value: '', label: '— None —' };

/** The first choice of a list filter: nothing is filtered out. */
export const ALL_OPTION = { value: '', label: 'All' };

/** The options whose label holds every word typed, in any order. Those that start with the text come first. */
export function matchOptions(options, text) {
  const typed = String(text ?? '').trim().toLowerCase();
  if (!typed) return options;
  const words = typed.split(/\s+/);
  const found = options.filter((option) => {
    const label = String(option.label ?? '').toLowerCase();
    return words.every((word) => label.includes(word));
  });
  const starts = (option) => String(option.label).toLowerCase().startsWith(typed);
  return [...found.filter(starts), ...found.filter((option) => !starts(option))];
}
