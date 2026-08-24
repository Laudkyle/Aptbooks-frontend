import { authStore } from '../../app/store/auth.store.js';
import { normalizeError } from './errors.js';

let inflight = null;

export function createAuthRefresher({ http, cookieRefreshMode }) {
  return async function refreshAccessToken() {
    if (inflight) return inflight;

    inflight = (async () => {
      if (!cookieRefreshMode) {
        throw new Error('Secure cookie refresh mode is required');
      }

      try {
        const res = await http.post('/auth/refresh', undefined, { skipAuthRefresh: true });
        const { accessToken } = res.data ?? {};
        if (!accessToken) throw new Error('Refresh did not return an access token');
        authStore.getState().setTokens({ accessToken });
        return accessToken;
      } catch (error) {
        const normalized = normalizeError(error);
        const wrapped = new Error(normalized.message);
        wrapped.name = 'RefreshFailed';
        wrapped.normalized = normalized;
        wrapped.status = normalized.status;
        wrapped.code = normalized.code;
        wrapped.details = normalized.details;
        wrapped.requestId = normalized.requestId;
        throw wrapped;
      } finally {
        inflight = null;
      }
    })();

    return inflight;
  };
}
