import { create } from 'zustand';

const LEGACY_STORAGE_KEY = 'aptbooks.auth.v1';

// Authentication credentials are intentionally memory-only. The long-lived
// refresh credential lives in an HttpOnly cookie and cannot be read by JS; the
// short-lived access token disappears on reload and is restored via /auth/refresh.
export const authStore = create((set) => ({
  accessToken: null,
  user: null,
  roles: [],
  permissions: [],
  sessionStatus: 'idle', // idle | restoring | ready
  // True right after a password sign-in until the user has confirmed which
  // organization to work in (see SelectOrganization page).
  orgChoicePending: false,

  setTokens: ({ accessToken }) => set({ accessToken: accessToken ?? null }),
  setIdentity: ({ user, roles, permissions }) => set({ user: user ?? null, roles: roles ?? [], permissions: permissions ?? [] }),
  setSessionStatus: (sessionStatus) => set({ sessionStatus }),
  setOrgChoicePending: (orgChoicePending) => set({ orgChoicePending: Boolean(orgChoicePending) }),
  clear: () => set({ accessToken: null, user: null, roles: [], permissions: [], sessionStatus: 'ready', orgChoicePending: false }),

  hydrate: () => {
    // Delete credentials written by older builds. Never hydrate auth secrets.
    try { localStorage.removeItem(LEGACY_STORAGE_KEY); } catch { /* ignore */ }
  },

  persist: () => {
    // No-op by design. Authentication state is not persisted to browser storage.
  }
}));

export function configureAuthPersistence() {
  // Backward-compatible exported hook. Persistence is permanently disabled.
}
