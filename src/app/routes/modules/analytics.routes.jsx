import { ROUTES } from "../../constants/routes.js";
import { PERMISSIONS } from "../../constants/permissions.js";
import { Lazy, RequirePermission } from "../route-elements.jsx";
import { DashboardBuilder, DashboardStudio, DashboardViewer, TemplateBuilder } from "../lazy-pages.jsx";

export const analyticsRoutes = [
  {
    path: ROUTES.analyticsDashboards,
    element: <RequirePermission any={[PERMISSIONS.reportingDashboardsRead, PERMISSIONS.reportingDashboardsManage]}><Lazy><DashboardStudio /></Lazy></RequirePermission>,
  },
  {
    path: ROUTES.analyticsDashboard(),
    element: <RequirePermission any={[PERMISSIONS.reportingDashboardsRead, PERMISSIONS.reportingDashboardsManage]}><Lazy><DashboardViewer /></Lazy></RequirePermission>,
  },
  {
    path: ROUTES.analyticsDashboardEdit(),
    element: <RequirePermission any={[PERMISSIONS.reportingDashboardsManage]}><Lazy><DashboardBuilder /></Lazy></RequirePermission>,
  },
  {
    path: ROUTES.analyticsTemplateEdit(),
    element: <RequirePermission any={[PERMISSIONS.reportingDashboardsManage]}><Lazy><TemplateBuilder /></Lazy></RequirePermission>,
  },
];
