function randomHex(bytes) {
  const values = new Uint8Array(bytes);
  globalThis.crypto.getRandomValues(values);
  return Array.from(values, (value) => value.toString(16).padStart(2, '0')).join('');
}

export function createTraceparent({ sampled = true } = {}) {
  if (!globalThis.crypto?.getRandomValues) return null;
  const traceId = randomHex(16);
  const spanId = randomHex(8);
  return `00-${traceId}-${spanId}-${sampled ? '01' : '00'}`;
}

export function traceIdFromTraceparent(value) {
  const match = /^00-([0-9a-f]{32})-[0-9a-f]{16}-[0-9a-f]{2}$/i.exec(String(value || '').trim());
  return match ? match[1].toLowerCase() : null;
}
