import { cleanQueryString } from "../query-string.js";

export const utilitiesEndpoints = {

    errors: (qs) =>
      `/utilities/errors?${cleanQueryString(qs)}`,
    errorStats: (qs) =>
      `/utilities/errors/stats/summary/?${cleanQueryString(qs)}`,
    errorCorrelation: (correlationId) => `/utilities/errors/${correlationId}`,

    clientLogs: (qs) =>
      `/utilities/client-logs?${cleanQueryString(qs)}`,
    clientLogsIngest: "/utilities/client-logs",

    i18nLocales: "/utilities/i18n/locales",
    i18nMessages: (locale) => `/utilities/i18n/messages/${locale}`,
    a11yStatus: "/utilities/a11y/status",
    releaseInfo: "/utilities/release/info",
    testsList: "/utilities/tests/list",
    testsRun: "/utilities/tests/run",
  };
