import React, { createContext, useMemo } from 'react';
import { authStore } from '../store/auth.store.js';

export const AbilityContext = createContext({
  can: () => false,
  hasAny: () => false
});

export function AbilityProvider({ children }) {
  const permissions = authStore((s) => s.permissions);

  const ability = useMemo(() => {
    const set = new Set(permissions ?? []);
    // "Manage" includes "read", as on the server.
    const can = (code) => set.has(code) || (String(code).endsWith('.read') && set.has(String(code).replace(/\.read$/, '.manage')));
    return { can, hasAny: (codes) => (codes ?? []).some(can) };
  }, [permissions]);

  return <AbilityContext.Provider value={ability}>{children}</AbilityContext.Provider>;
}
