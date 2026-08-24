export const utilitiesEndpoints = {
    scheduledTasks: "/utilities/scheduled-tasks",
    scheduledTaskToggle: (code, status) =>
      `/utilities/scheduled-tasks/${code}/${status}/toggle`,
    scheduledTaskRuns: (code, qs) =>
      `/utilities/scheduled-tasks/${code}/runs?${new URLSearchParams(qs ?? {}).toString()}`,
    scheduledTaskRunNow: (code) => `/utilities/scheduled-tasks/${code}/run`,
    scheduledTaskRunDetail: (code, runId) =>
      `/utilities/scheduled-tasks/${code}/runs/${runId}`,

    errors: (qs) =>
      `/utilities/errors?${new URLSearchParams(qs ?? {}).toString()}`,
    errorStats: (qs) =>
      `/utilities/errors/stats/summary/?${new URLSearchParams(qs ?? {}).toString()}`,
    errorCorrelation: (correlationId) => `/utilities/errors/${correlationId}`,

    clientLogs: (qs) =>
      `/utilities/client-logs?${new URLSearchParams(qs ?? {}).toString()}`,
    clientLogsIngest: "/utilities/client-logs",

    i18nLocales: "/utilities/i18n/locales",
    i18nMessages: (locale) => `/utilities/i18n/messages/${locale}`,
    a11yStatus: "/utilities/a11y/status",
    releaseInfo: "/utilities/release/info",
    testsList: "/utilities/tests/list",
    testsRun: "/utilities/tests/run",
  };
