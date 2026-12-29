import React, { createContext, useEffect, useMemo } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { bootstrap } from '../bootstrap/init.js';
import { makeQueryClient } from '../../shared/query/queryClient.js';
import { createHttpClient } from '../../shared/api/http.js';
import { AuthProvider } from './AuthProvider.jsx';
import { OrgProvider } from './OrgProvider.jsx';
import { AbilityProvider } from './AbilityProvider.jsx';
import { ConfirmHost } from '../../shared/components/ui/confirmAction.jsx';
import { ToastProvider } from '../../shared/components/ui/Toast.jsx';
import { uiStore } from '../store/ui.store.js';
import { ValidationEffects } from '../../shared/forms/ValidationEffects.jsx';
import { startBrowserPerformanceDiagnostics } from '../../shared/observability/browserPerformance.js';
import { startPrintLayout } from '../../shared/print/printLayout.js';
import { DEFAULT_FONT_FAMILY, fontStack } from '../../shared/styles/typography.js';

export const ConfigContext = createContext(null);
export const ApiContext = createContext(null);

const config = bootstrap();
const queryClient = makeQueryClient();

function ThemeSync({ children }) {
  const theme = uiStore((s) => s.theme);
  const fontFamily = uiStore((s) => s.fontFamily);
  const fontScale = uiStore((s) => s.fontScale);

  useEffect(() => {
    uiStore.getState().hydrate();
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const resolvedTheme = theme === 'dark' ? 'dark' : 'light';
    root.dataset.theme = resolvedTheme;
    root.style.colorScheme = resolvedTheme;
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    if (fontFamily && fontFamily !== DEFAULT_FONT_FAMILY) root.style.setProperty('--app-font-family', fontStack(fontFamily));
    else root.style.removeProperty('--app-font-family');
    root.style.setProperty('--app-font-scale', String(fontScale || 1));
  }, [fontFamily, fontScale]);

  return children;
}

export function AppProviders({ children }) {
  useEffect(() => startBrowserPerformanceDiagnostics(), []);
  useEffect(() => startPrintLayout(), []);

  const api = useMemo(() => {
    return {
      http: createHttpClient({ baseURL: config.apiUrl, cookieRefreshMode: config.cookieRefreshMode, traceSampleRatio: config.traceSampleRatio }),
      config
    };
  }, []);

  return (
    <ConfigContext.Provider value={config}>
      <ApiContext.Provider value={api}>
        <QueryClientProvider client={queryClient}>
          <ThemeSync>
            <ToastProvider>
              <ValidationEffects />
              <AuthProvider>
                <OrgProvider>
                  <AbilityProvider>{children}</AbilityProvider>
                </OrgProvider>
              </AuthProvider>
              <ConfirmHost />
            </ToastProvider>
          </ThemeSync>
        </QueryClientProvider>
      </ApiContext.Provider>
    </ConfigContext.Provider>
  );
}
