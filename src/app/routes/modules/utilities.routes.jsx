import { ROUTES } from "../../constants/routes.js";
import { PERMISSIONS } from "../../constants/permissions.js";
import { Lazy, RequirePermission } from "../route-elements.jsx";
import {
  A11yChecks,
  ClientLogs,
  ErrorLogs,
  I18nAdmin,
  ReleaseInfo,
  SystemHealth
} from "../lazy-pages.jsx";

// Utilities
export const utilitiesRoutes = [
  {
    path: ROUTES.utilitiesHealth,
    element: (
      <RequirePermission any={[PERMISSIONS.settingsRead]}>
        <Lazy>
          <SystemHealth />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.utilitiesErrors,
    element: (
      <RequirePermission any={[PERMISSIONS.settingsRead]}>
        <Lazy>
          <ErrorLogs />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.utilitiesClientLogs,
    element: (
      <RequirePermission any={[PERMISSIONS.clientLogsRead]}>
        <Lazy>
          <ClientLogs />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.utilitiesI18n,
    element: (
      <RequirePermission any={[PERMISSIONS.i18nRead]}>
        <Lazy>
          <I18nAdmin />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.utilitiesA11y,
    element: (
      <RequirePermission any={[PERMISSIONS.a11yRead]}>
        <Lazy>
          <A11yChecks />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.utilitiesRelease,
    element: (
      <RequirePermission any={[PERMISSIONS.releaseRead]}>
        <Lazy>
          <ReleaseInfo />
        </Lazy>
      </RequirePermission>
    ),
  },
];
