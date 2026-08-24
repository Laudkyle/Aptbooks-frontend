export const authEndpoints = {
    login: "/auth/login",
    register: "/auth/register",
    forgotPassword: "/auth/forgot-password",
    resetPassword: "/auth/reset-password",
    refresh: "/auth/refresh",
    logout: "/auth/logout",
    logoutAll: "/auth/logout-all",
    twofa: {
      enroll: "/auth/2fa/enroll",
      verify: "/auth/2fa/verify",
      disableRequest: "/auth/2fa/disable/request",
      disable: "/auth/2fa/disable",
    },
  };
