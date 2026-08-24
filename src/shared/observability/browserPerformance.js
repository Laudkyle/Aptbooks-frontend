import { clientLogger } from '../utils/clientLogger.js';

function safeObserve(type, callback) {
  if (!globalThis.PerformanceObserver) return null;
  try {
    const observer = new PerformanceObserver((list) => callback(list.getEntries()));
    observer.observe({ type, buffered: true });
    return observer;
  } catch (_) {
    return null;
  }
}

export function startBrowserPerformanceDiagnostics() {
  const observers = [];
  const navigation = performance?.getEntriesByType?.('navigation')?.[0];
  if (navigation) {
    clientLogger.debug('Browser navigation performance', {
      durationMs: Math.round(navigation.duration || 0),
      domContentLoadedMs: Math.round(navigation.domContentLoadedEventEnd || 0),
    });
  }
  const lcp = safeObserve('largest-contentful-paint', (entries) => {
    const latest = entries.at(-1);
    if (latest) clientLogger.debug('Browser LCP', { durationMs: Math.round(latest.startTime || 0) });
  });
  if (lcp) observers.push(lcp);
  return () => observers.forEach((observer) => observer.disconnect());
}
