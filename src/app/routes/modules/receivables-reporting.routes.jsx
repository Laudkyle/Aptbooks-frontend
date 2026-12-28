import { Navigate } from "react-router-dom";
import { ROUTES } from "../../constants/routes.js";
import { PERMISSIONS } from "../../constants/permissions.js";
import { Lazy, RequirePermission } from "../route-elements.jsx";
import {
  AgingBucketSets,
  CashFlowSetup,
  ReportApAging,
  ReportApOpenItems,
  ReportApVendorStatement,
  ReportArAging,
  ReportArCustomerStatement,
  ReportArOpenItems,
  VendorTaxForms
} from "../lazy-pages.jsx";

// Phase 5 — Reporting
export const receivablesReportingRoutes = [
  {
    path: ROUTES.reportArAging,
    element: (
      <RequirePermission any={[PERMISSIONS.reportingArRead]}>
        <Lazy>
          <ReportArAging />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.reportArOpenItems,
    element: (
      <RequirePermission any={[PERMISSIONS.reportingArRead]}>
        <Lazy>
          <ReportArOpenItems />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.reportArCustomerStatement,
    element: (
      <RequirePermission any={[PERMISSIONS.reportingArRead]}>
        <Lazy>
          <ReportArCustomerStatement />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.reportApAging,
    element: (
      <RequirePermission any={[PERMISSIONS.reportingApRead]}>
        <Lazy>
          <ReportApAging />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.reportApOpenItems,
    element: (
      <RequirePermission any={[PERMISSIONS.reportingApRead]}>
        <Lazy>
          <ReportApOpenItems />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.reportApVendorStatement,
    element: (
      <RequirePermission any={[PERMISSIONS.reportingApRead]}>
        <Lazy>
          <ReportApVendorStatement />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.reportVendorTaxForms,
    element: (
      <RequirePermission any={[PERMISSIONS.taxFormsRead, PERMISSIONS.taxFormsManage]}>
        <Lazy>
          <VendorTaxForms />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.reportAgingRanges,
    element: (
      <RequirePermission any={[PERMISSIONS.reportingConfigManage]}>
        <Lazy>
          <AgingBucketSets />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.reportCashFlowSetup,
    element: (
      <RequirePermission any={[PERMISSIONS.reportingConfigManage]}>
        <Lazy>
          <CashFlowSetup />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.reportTax,
    element: <Navigate to={ROUTES.accountingTaxReports} replace />,
  },
];
