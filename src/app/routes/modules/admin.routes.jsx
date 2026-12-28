import { ROUTES } from "../../constants/routes.js";
import { PERMISSIONS } from "../../constants/permissions.js";
import { Lazy, RequirePermission } from "../route-elements.jsx";
import {
  ApiKeyList,
  Connections,
  DimensionRules,
  OrganizationSettings,
  PermissionMatrix,
  RoleDetail,
  RoleList,
  SystemSettings,
  UserDetail,
  UserList,
  Webhooks
} from "../lazy-pages.jsx";

// Admin
export const adminRoutes = [
  {
    path: ROUTES.adminOrg,
    element: (
      <RequirePermission
        any={[PERMISSIONS.settingsRead, PERMISSIONS.settingsManage]}
      >
        <Lazy>
          <OrganizationSettings />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.adminUsers,
    element: (
      <RequirePermission
        any={[PERMISSIONS.usersRead, PERMISSIONS.usersManage]}
      >
        <Lazy>
          <UserList />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.adminUserDetail(),
    element: (
      <RequirePermission
        any={[PERMISSIONS.usersRead, PERMISSIONS.usersManage]}
      >
        <Lazy>
          <UserDetail />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.adminRoles,
    element: (
      <RequirePermission
        any={[PERMISSIONS.rbacRolesRead, PERMISSIONS.rbacRolesManage]}
      >
        <Lazy>
          <RoleList />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.adminRoleDetail(),
    element: (
      <RequirePermission
        any={[PERMISSIONS.rbacRolesRead, PERMISSIONS.rbacRolesManage]}
      >
        <Lazy>
          <RoleDetail />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.adminPermissions,
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.rbacPermissionsRead,
          PERMISSIONS.rbacRolesRead,
        ]}
      >
        <Lazy>
          <PermissionMatrix />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.adminSettings,
    element: (
      <RequirePermission
        any={[PERMISSIONS.settingsRead, PERMISSIONS.settingsManage]}
      >
        <Lazy>
          <SystemSettings />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.adminDimensionSecurity,
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.dimensionSecurityRead,
          PERMISSIONS.dimensionSecurityManage,
        ]}
      >
        <Lazy>
          <DimensionRules />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.adminApiKeys,
    element: (
      <RequirePermission
        any={[PERMISSIONS.settingsRead, PERMISSIONS.settingsManage]}
      >
        <Lazy>
          <ApiKeyList />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.adminWebhooks,
    element: (
      <RequirePermission any={[PERMISSIONS.webhooksManage]}>
        <Lazy>
          <Webhooks />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.adminConnections,
    element: (
      <RequirePermission any={[PERMISSIONS.integrationConnectionsRead, PERMISSIONS.integrationConnectionsManage]}>
        <Lazy>
          <Connections />
        </Lazy>
      </RequirePermission>
    ),
  },
];
