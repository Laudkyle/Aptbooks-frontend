export const healthEndpoints = {
    healthz: "/healthz",
    readyz: "/readyz",
    system: "/health/system",
    modules: "/health/modules",
    moduleDetail: (moduleKey) => `/health/modules/${encodeURIComponent(String(moduleKey).replace(/\//g, "~"))}`,
  };
