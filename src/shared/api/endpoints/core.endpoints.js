import { cleanQueryString } from "../query-string.js";

export const coreEndpoints = {
    users: {
      me: "/core/users/me",
      meOrganizations: "/core/users/me/organizations",
      switchOrganization: "/core/users/me/switch-organization",
      meLoginHistory: (limit = 50) =>
        `/core/users/me/login-history?limit=${limit}`,
      meSignature: "/core/users/me/signature",
      signature: (id) => `/core/users/${id}/signature`,
      list: "/core/users",
      create: "/core/users/create/",
      detail: (id) => `/core/users/${id}`,
      update: (id) => `/core/users/${id}`,
      disable: (id) => `/core/users/${id}/disable`,
      enable: (id) => `/core/users/${id}/enable`,
      remove: (id) => `/core/users/${id}`,
      assignRoles: (id) => `/core/users/${id}/roles`,
      removeRoles: (id) => `/core/users/${id}/roles`,
      loginHistoryAdmin: (userId, qs) => {
        const u = new URLSearchParams(qs ?? {});
        return `/core/users/${userId}/login-history?${u.toString()}`;
      },
    },
    organizations: {
      me: "/core/organizations/me",
      updateMe: "/core/organizations/me",
      uploadLogo: "/core/organizations/me/logo",
    },
    permissions: {
      list: "/core/permissions",
    },
    roles: {
      list: "/core/roles",
      create: "/core/roles",
      update: (id) => `/core/roles/${id}`,
      remove: (id) => `/core/roles/${id}`,
      matrix: "/core/roles/matrix",
      permissions: (id) => `/core/roles/${id}/permissions`,
      attachPermissions: (id) => `/core/roles/${id}/permissions`,
      detachPermissions: (id) => `/core/roles/${id}/permissions`,
      templates: "/core/roles/templates",
    },
    settings: {
      list: (qs) =>
        `/core/settings?${new URLSearchParams(qs ?? {}).toString()}`,
      get: (key) => `/core/settings/${encodeURIComponent(key)}`,
      put: (key) => `/core/settings/${encodeURIComponent(key)}`,
      bulk: "/core/settings/bulk",
      onboarding: {
        get: "/core/settings/onboarding",
        complete: "/core/settings/onboarding",
      },

      workflowStatics: {
        list: "/core/settings/workflow-statics",
        resolve: (qs) =>
          `/core/settings/workflow-statics/resolve?${new URLSearchParams(qs ?? {}).toString()}`,
        get: (id) => `/core/settings/workflow-statics/${id}`,
        create: "/core/settings/workflow-statics",
        update: (id) => `/core/settings/workflow-statics/${id}`,
        remove: (id) => `/core/settings/workflow-statics/${id}`,
      },
    },
    dimensionSecurity: {
      rules: (qs) => {
        const query = cleanQueryString(qs);
        return `/core/dimension-security/rules${query ? `?${query}` : ''}`;
      },
      options: "/core/dimension-security/options",
      createRule: "/core/dimension-security/rules",
      updateRule: (ruleId) => `/core/dimension-security/rules/${ruleId}`,
      removeRule: (ruleId) => `/core/dimension-security/rules/${ruleId}`,
    },
    apiKeys: {
      list: "/core/api-keys",
      create: "/core/api-keys",
      revoke: (id) => `/core/api-keys/${id}/revoke`,
    },
    notifications: {
      list: "/core/notifications",
      markRead: (id) => `/core/notifications/${id}/read`,
      bulkMarkRead: "/core/notifications/mark-read",
      smtpGet: "/core/notifications/smtp",
      smtpPut: "/core/notifications/smtp",
      smtpTest: "/core/notifications/smtp/test",
    },
  };
