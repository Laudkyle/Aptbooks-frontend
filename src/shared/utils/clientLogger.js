const isDev = Boolean(import.meta.env?.DEV);

function errorMeta(error) {
  if (!error) return undefined;
  if (error instanceof Error) return { name: error.name, message: error.message };
  if (typeof error === 'string') return { message: error };
  return { message: 'Client operation failed' };
}

const SAFE_META_KEYS = new Set(['componentStack', 'durationMs', 'domContentLoadedMs', 'traceId', 'requestId', 'route']);
function safeMeta(meta) {
  if (!meta || typeof meta !== 'object') return undefined;
  const out = {};
  for (const [key, value] of Object.entries(meta)) {
    if (!SAFE_META_KEYS.has(key)) continue;
    if (typeof value === 'string') out[key] = value.slice(0, 4000);
    else if (typeof value === 'number' && Number.isFinite(value)) out[key] = value;
  }
  return Object.keys(out).length ? out : undefined;
}

// Keep browser diagnostics structured and intentionally free of business payloads,
// tokens, idempotency keys, tax profiles, or financial document contents.
export const clientLogger = {
  debug(message, meta) {
    if (isDev) console.debug(message, safeMeta(meta) || '');
  },
  warn(message, error, meta) {
    console.warn(message, { ...(errorMeta(error) || {}), ...(safeMeta(meta) || {}) });
  },
  error(message, error, meta) {
    console.error(message, { ...(errorMeta(error) || {}), ...(safeMeta(meta) || {}) });
  },
};
