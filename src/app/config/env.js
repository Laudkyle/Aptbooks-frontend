export function readEnv() {
  const e = import.meta.env;
  if (!e.VITE_API_URL) throw new Error('VITE_API_URL is missing. Check .env');
  const cookieRefreshMode = (e.VITE_COOKIE_REFRESH_MODE ?? 'true') === 'true';
  if (import.meta.env.PROD && !cookieRefreshMode) {
    throw new Error('VITE_COOKIE_REFRESH_MODE=true is required for production builds');
  }
  const traceSampleRatio = Number.parseFloat(e.VITE_TRACE_SAMPLE_RATIO ?? (import.meta.env.PROD ? '0.1' : '1'));
  if (!Number.isFinite(traceSampleRatio) || traceSampleRatio < 0 || traceSampleRatio > 1) {
    throw new Error('VITE_TRACE_SAMPLE_RATIO must be between 0 and 1');
  }
  return {
    apiUrl: e.VITE_API_URL,
    appName: e.VITE_APP_NAME ?? 'AptBooks',
    cookieRefreshMode,
    logLevel: e.VITE_LOG_LEVEL ?? 'info',
    traceSampleRatio
  };
}
