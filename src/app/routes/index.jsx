import { createBrowserRouter, Navigate } from "react-router-dom";
import { Lazy, RequirePermission } from "./route-elements.jsx";
import { ApprovalQueue, ForgotPassword, GlobalSearch, Login, NotificationCenter, Register, ResetPassword, SelectOrganization, Tutorials } from "./lazy-pages.jsx";
import { accountingRoutes } from "./modules/accounting.routes.jsx";
import { taxRoutes } from "./modules/tax.routes.jsx";
import { businessRoutes } from "./modules/business.routes.jsx";
import { transactionsRoutes } from "./modules/transactions.routes.jsx";
import { arOpsRoutes } from "./modules/ar-ops.routes.jsx";
import { receivablesReportingRoutes } from "./modules/receivables-reporting.routes.jsx";
import { assetsRoutes } from "./modules/assets.routes.jsx";
import { inventoryRoutes } from "./modules/inventory.routes.jsx";
import { commerceRoutes } from "./modules/commerce.routes.jsx";
import { planningRoutes } from "./modules/planning.routes.jsx";
import { analyticsRoutes } from "./modules/analytics.routes.jsx";
import { hrRoutes } from "./modules/hr.routes.jsx";
import { adminRoutes } from "./modules/admin.routes.jsx";
import { utilitiesRoutes } from "./modules/utilities.routes.jsx";
import { bankingRoutes } from "./modules/banking.routes.jsx";
import { printingRoutes } from "./modules/printing.routes.jsx";
import { complianceRoutes } from "./modules/compliance.routes.jsx";
import { workflowRoutes } from "./modules/workflow.routes.jsx";
import { ProtectedRoute, GuestRoute } from "./route-guards.jsx";
import { ROUTES } from "../constants/routes.js";
import { PERMISSIONS } from "../constants/permissions.js";
import { AppShell } from "../../shared/components/layout/AppShell.jsx";
import Dashboard from "../../pages/Dashboard.jsx";
import Me from "../../pages/Me.jsx";
import NotFound from "../../pages/NotFound.jsx";
import Forbidden from "../../pages/Forbidden.jsx";

export const router = createBrowserRouter([
  {
    element: <GuestRoute />,
    children: [
      {
        path: ROUTES.login,
        element: (
          <Lazy>
            <Login />
          </Lazy>
        ),
      },
      {
        path: ROUTES.register,
        element: (
          <Lazy>
            <Register />
          </Lazy>
        ),
      },
      {
        path: ROUTES.forgotPassword,
        element: (
          <Lazy>
            <ForgotPassword />
          </Lazy>
        ),
      },
      {
        path: ROUTES.resetPassword,
        element: (
          <Lazy>
            <ResetPassword />
          </Lazy>
        ),
      },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        path: ROUTES.selectOrganization,
        element: (
          <Lazy>
            <SelectOrganization />
          </Lazy>
        ),
      },
      {
        element: <AppShell />,
        children: [
          { path: ROUTES.dashboard, element: <Dashboard /> },
          { path: ROUTES.me, element: <Me /> },
          { path: ROUTES.tutorials, element: <Lazy><Tutorials /></Lazy> },

          {
            path: ROUTES.search,
            element: (
              <Lazy>
                <GlobalSearch />
              </Lazy>
            ),
          },
          {
            path: ROUTES.notifications,
            element: (
              <Lazy>
                <NotificationCenter />
              </Lazy>
            ),
          },
          {
            path: ROUTES.approvalsInbox,
            element: (
              <RequirePermission any={[PERMISSIONS.approvalsInboxRead, PERMISSIONS.approvalsAct]}>
                <Lazy>
                  <ApprovalQueue />
                </Lazy>
              </RequirePermission>
            ),
          },
          ...accountingRoutes,
          ...taxRoutes,
          ...businessRoutes,
          ...transactionsRoutes,
          ...arOpsRoutes,
          ...receivablesReportingRoutes,
          ...assetsRoutes,
          ...inventoryRoutes,
          ...commerceRoutes,
          ...planningRoutes,
          ...analyticsRoutes,
          ...hrRoutes,
          ...adminRoutes,
          ...utilitiesRoutes,
          ...bankingRoutes,
          ...printingRoutes,
          ...complianceRoutes,
          ...workflowRoutes,

          { path: "/forbidden", element: <Forbidden /> },
          { path: "*", element: <NotFound /> },
        ],
      },
    ],
  },
  { path: "*", element: <Navigate to={ROUTES.dashboard} replace /> },
]);
