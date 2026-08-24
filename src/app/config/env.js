import { z } from 'zod';

const EnvSchema = z.object({
  VITE_API_URL: z.string().min(1),
  VITE_APP_NAME: z.string().optional(),
  VITE_COOKIE_REFRESH_MODE: z.string().optional(),
  VITE_LOG_LEVEL: z.string().optional(),
  VITE_TRACE_SAMPLE_RATIO: z.string().optional()
});

export function readEnv() {
  const parsed = EnvSchema.safeParse(import.meta.env);
  if (!parsed.success) {
    // eslint-disable-next-line no-console
    console.error('Invalid environment variables', parsed.error.flatten());
    throw new Error('Invalid environment variables. Check .env');
  }
  const e = parsed.data;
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
