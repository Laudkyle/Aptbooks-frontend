import React, { createContext, useCallback, useEffect, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiContext } from './AppProviders.jsx';
import { authStore } from '../store/auth.store.js';
import { orgStore } from '../store/org.store.js';
import { qk } from '../../shared/query/keys.js';
import { normalizeError } from '../../shared/api/errors.js';
import { endpoints } from '../../shared/api/endpoints.js';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { http, config } = React.useContext(ApiContext);
  const qc = useQueryClient();

  const accessToken = authStore((s) => s.accessToken);
  const user = authStore((s) => s.user);
  const sessionStatus = authStore((s) => s.sessionStatus);

  useEffect(() => {
    if (sessionStatus !== 'idle') return;

    // Runs once per page load. No cancellation flag on purpose: under React
    // StrictMode the effect is mounted twice, and cancelling the first run left
    // the session stuck in 'restoring' (blank screen) because the second run
    // sees a non-idle status and skips. Store updates are safe after unmount.
    const restore = async () => {
      authStore.getState().setSessionStatus('restoring');
      if (!config.cookieRefreshMode) {
        authStore.getState().setSessionStatus('ready');
        return;
      }
      try {
        const res = await http.post(endpoints.auth.refresh, undefined, { skipAuthRefresh: true });
        if (res.data?.accessToken) {
          authStore.getState().setTokens({ accessToken: res.data.accessToken });
        }
      } catch {
        authStore.getState().clear();
      } finally {
        authStore.getState().setSessionStatus('ready');
      }
    };

    void restore();
  }, [config.cookieRefreshMode, http, sessionStatus]);

  const meQuery = useQuery({
    queryKey: qk.me,
    queryFn: async () => {
      const res = await http.get(endpoints.core.users.me);
      return res.data;
    },
    enabled: Boolean(accessToken),
    staleTime: 10_000
  });

  useEffect(() => {
    if (meQuery.data?.user) {
      authStore.getState().setIdentity({
        user: meQuery.data.user,
        roles: meQuery.data.roles,
        permissions: meQuery.data.permissions
      });
    }
  }, [meQuery.data]);

  const login = useCallback(
    async ({ email, password, otp, challengeId }) => {
      const res = await http.post(endpoints.auth.login, {
        email,
        password,
        ...(otp ? { otp } : {}),
        ...(challengeId ? { challengeId } : {})
      });
      if (res.data?.twoFactorRequired) return res.data;
      const { accessToken: at } = res.data ?? {};
      if (!at) throw new Error('Login did not return an access token');
      // Set the token and the pending org choice together so route guards send
      // the user to the organization picker instead of straight into the app.
      authStore.setState({ accessToken: at, orgChoicePending: true });
      await qc.invalidateQueries({ queryKey: qk.me });
      return res.data;
    },
    [http, qc]
  );

  const register = useCallback(
    async ({ organizationName, baseCurrencyCode, email, password }) => {
      const res = await http.post(endpoints.auth.register, { organizationName, baseCurrencyCode, email, password });
      const tokens = res.data?.tokens;
      if (tokens?.accessToken) {
        authStore.getState().setTokens({ accessToken: tokens.accessToken });
      }
      if (res.data?.user) {
        authStore.getState().setIdentity({ user: res.data.user, roles: [], permissions: [] });
      }
      await qc.invalidateQueries({ queryKey: qk.me });
      return res.data;
    },
    [http, qc]
  );

  const forgotPassword = useCallback(
    async ({ email }) => {
      const res = await http.post(endpoints.auth.forgotPassword, { email });
      return res.data;
    },
    [http]
  );

  const resetPassword = useCallback(
    async ({ token, newPassword }) => {
      const res = await http.post(endpoints.auth.resetPassword, { token, newPassword });
      return res.data;
    },
    [http]
  );

  const logout = useCallback(
    async () => {
      try {
        await http.post(endpoints.auth.logout);
      } finally {
        authStore.getState().clear();
        orgStore.getState().clear();
        qc.clear();
      }
    },
    [http, qc]
  );

  const logoutAll = useCallback(
    async () => {
      try {
        await http.post(endpoints.auth.logoutAll);
      } finally {
        authStore.getState().clear();
        orgStore.getState().clear();
        qc.clear();
      }
    },
    [http, qc]
  );

  const enroll2fa = useCallback(async () => {
    const res = await http.post(endpoints.auth.twofa.enroll);
    return res.data;
  }, [http]);

  const verify2fa = useCallback(
    async ({ challengeId, otp }) => {
      const res = await http.post(endpoints.auth.twofa.verify, { challengeId, otp });
      await qc.invalidateQueries({ queryKey: qk.me });
      return res.data;
    },
    [http, qc]
  );

  const requestDisable2fa = useCallback(
    async ({ password }) => {
      const res = await http.post(endpoints.auth.twofa.disableRequest, { password });
      return res.data;
    },
    [http]
  );

  const disable2fa = useCallback(
    async ({ password, challengeId, otp }) => {
      const res = await http.post(endpoints.auth.twofa.disable, { password, challengeId, otp });
      await qc.invalidateQueries({ queryKey: qk.me });
      return res.data;
    },
    [http, qc]
  );

  const value = useMemo(
    () => ({
      isAuthenticated: Boolean(accessToken),
      sessionStatus,
      accessToken,
      user,
      meQuery,
      login,
      register,
      forgotPassword,
      resetPassword,
      logout,
      logoutAll,
      enroll2fa,
      verify2fa,
      requestDisable2fa,
      disable2fa,
      error: meQuery.error ? normalizeError(meQuery.error) : null
    }),
    [accessToken, sessionStatus, user, meQuery, login, register, forgotPassword, resetPassword, logout, logoutAll, enroll2fa, verify2fa, requestDisable2fa, disable2fa]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
