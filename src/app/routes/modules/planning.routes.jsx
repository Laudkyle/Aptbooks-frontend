import { Navigate } from "react-router-dom";
import { ROUTES } from "../../constants/routes.js";
import { PERMISSIONS } from "../../constants/permissions.js";
import { Lazy, RequirePermission } from "../route-elements.jsx";
import {
  Allocations,
  BudgetDetail,
  Budgets,
  Centers,
  ForecastDetail,
  Forecasts,
  KPIs,
  ManagementReports,
  ProjectDetail,
  Projects,
  SavedReports
} from "../lazy-pages.jsx";

// Phase 7 — Reporting & Planning
export const planningRoutes = [
  {
    path: ROUTES.planningCenters("cost"),
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.reportingCentersRead,
          PERMISSIONS.reportingCentersManage,
        ]}
      >
        <Lazy>
          <Centers />
        </Lazy>
      </RequirePermission>
    ),
  },

  {
    path: ROUTES.planningCenters("profit"),
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.reportingCentersRead,
          PERMISSIONS.reportingCentersManage,
        ]}
      >
        <Lazy>
          <Centers />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.planningCenters("investment"),
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.reportingCentersRead,
          PERMISSIONS.reportingCentersManage,
        ]}
      >
        <Lazy>
          <Centers />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.planningProjects,
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.reportingProjectsRead,
          PERMISSIONS.reportingProjectsManage,
        ]}
      >
        <Lazy>
          <Projects />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.planningProjectDetail(":id"),
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.reportingProjectsRead,
          PERMISSIONS.reportingProjectsManage,
        ]}
      >
        <Lazy>
          <ProjectDetail />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.planningBudgets,
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.reportingBudgetsRead,
          PERMISSIONS.reportingBudgetsManage,
        ]}
      >
        <Lazy>
          <Budgets />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.planningBudgetDetail(":id"),
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.reportingBudgetsRead,
          PERMISSIONS.reportingBudgetsManage,
        ]}
      >
        <Lazy>
          <BudgetDetail />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.planningForecasts,
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.reportingForecastsRead,
          PERMISSIONS.reportingForecastsManage,
        ]}
      >
        <Lazy>
          <Forecasts />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.planningForecastDetail(":id"),
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.reportingForecastsRead,
          PERMISSIONS.reportingForecastsManage,
        ]}
      >
        <Lazy>
          <ForecastDetail />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.planningAllocations,
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.reportingAllocationsRead,
          PERMISSIONS.reportingAllocationsManage,
        ]}
      >
        <Lazy>
          <Allocations />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.planningKpis,
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.reportingKpisRead,
          PERMISSIONS.reportingKpisManage,
        ]}
      >
        <Lazy>
          <KPIs />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.planningDashboards,
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.reportingDashboardsRead,
          PERMISSIONS.reportingDashboardsManage,
        ]}
      >
        <Navigate to={ROUTES.analyticsDashboards} replace />
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.planningSavedReports,
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.reportingReportsRead,
          PERMISSIONS.reportingReportsManage,
        ]}
      >
        <Lazy>
          <SavedReports />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.planningManagement,
    element: (
      <RequirePermission any={[PERMISSIONS.reportingManagementRead]}>
        <Lazy>
          <ManagementReports />
        </Lazy>
      </RequirePermission>
    ),
  },
];
