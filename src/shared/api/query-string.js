export function cleanQueryString(qs = {}) {
  const entries = Object.entries(qs || {}).filter(([, value]) => {
    if (value === undefined || value === null || value === '') return false;
    const text = String(value).trim().toLowerCase();
    return text !== 'undefined' && text !== 'null';
  });
  return new URLSearchParams(entries).toString();
}
