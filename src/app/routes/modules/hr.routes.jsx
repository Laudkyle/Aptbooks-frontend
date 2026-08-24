import { ROUTES } from "../../constants/routes.js";
import { PERMISSIONS } from "../../constants/permissions.js";
import { Lazy, RequirePermission } from "../route-elements.jsx";
import {
  GhanaDisengagedSchedule,
  GhanaPayeReturnDetail,
  GhanaPayeReturns,
  GhanaPayrollOverview,
  GhanaPayrollRemittances,
  GhanaPensionSchedule,
  HrBenefits,
  HrCompensationBands,
  HrDepartments,
  HrEmployees,
  HrGrades,
  HrLeave,
  HrOverview,
  HrPayroll,
  HrPositions,
  HrReports,
  HrStatutory
} from "../lazy-pages.jsx";

// Phase 11 — Human Resources
export const hrRoutes = [
  {
    path: ROUTES.hr,
    element: (
      <RequirePermission any={[PERMISSIONS.hrEmployeesRead, PERMISSIONS.hrDepartmentsRead, PERMISSIONS.hrPayrollRead, PERMISSIONS.hrReportsRead]}>
        <Lazy><HrOverview /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.hrEmployees,
    element: (
      <RequirePermission any={[PERMISSIONS.hrEmployeesRead, PERMISSIONS.hrEmployeesManage]}>
        <Lazy><HrEmployees /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.hrDepartments,
    element: (
      <RequirePermission any={[PERMISSIONS.hrDepartmentsRead, PERMISSIONS.hrDepartmentsManage]}>
        <Lazy><HrDepartments /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.hrGrades,
    element: (
      <RequirePermission any={[PERMISSIONS.hrGradesRead, PERMISSIONS.hrGradesManage]}>
        <Lazy><HrGrades /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.hrPositions,
    element: (
      <RequirePermission any={[PERMISSIONS.hrPositionsRead, PERMISSIONS.hrPositionsManage]}>
        <Lazy><HrPositions /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.hrCompensationBands,
    element: (
      <RequirePermission any={[PERMISSIONS.hrCompensationBandsRead, PERMISSIONS.hrCompensationBandsManage]}>
        <Lazy><HrCompensationBands /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.hrPayroll,
    element: (
      <RequirePermission any={[PERMISSIONS.hrPayrollRead, PERMISSIONS.hrPayrollManage, PERMISSIONS.hrPayrollPost]}>
        <Lazy><HrPayroll /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.hrPayrollGhana,
    element: <RequirePermission any={[PERMISSIONS.hrPayrollGhanaRead, PERMISSIONS.hrPayrollGhanaManage, PERMISSIONS.hrPayrollGhanaFile]}><Lazy><GhanaPayrollOverview /></Lazy></RequirePermission>,
  },
  {
    path: ROUTES.hrPayrollGhanaReturns,
    element: <RequirePermission any={[PERMISSIONS.hrPayrollGhanaRead]}><Lazy><GhanaPayeReturns /></Lazy></RequirePermission>,
  },
  {
    path: ROUTES.hrPayrollGhanaReturnDetail(),
    element: <RequirePermission any={[PERMISSIONS.hrPayrollGhanaRead]}><Lazy><GhanaPayeReturnDetail /></Lazy></RequirePermission>,
  },
  {
    path: ROUTES.hrPayrollGhanaPensions,
    element: <RequirePermission any={[PERMISSIONS.hrPayrollGhanaRead]}><Lazy><GhanaPensionSchedule /></Lazy></RequirePermission>,
  },
  {
    path: ROUTES.hrPayrollGhanaDisengaged,
    element: <RequirePermission any={[PERMISSIONS.hrPayrollGhanaRead]}><Lazy><GhanaDisengagedSchedule /></Lazy></RequirePermission>,
  },
  {
    path: ROUTES.hrPayrollGhanaRemittances,
    element: <RequirePermission any={[PERMISSIONS.hrPayrollGhanaRead]}><Lazy><GhanaPayrollRemittances /></Lazy></RequirePermission>,
  },
  {
    path: ROUTES.hrLeave,
    element: (
      <RequirePermission any={[PERMISSIONS.hrLeaveRead, PERMISSIONS.hrLeaveManage]}>
        <Lazy><HrLeave /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.hrBenefits,
    element: (
      <RequirePermission any={[PERMISSIONS.hrBenefitsRead, PERMISSIONS.hrBenefitsManage]}>
        <Lazy><HrBenefits /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.hrStatutory,
    element: (
      <RequirePermission any={[PERMISSIONS.hrStatutoryRead, PERMISSIONS.hrStatutoryManage]}>
        <Lazy><HrStatutory /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.hrReports,
    element: (
      <RequirePermission any={[PERMISSIONS.hrReportsRead]}>
        <Lazy><HrReports /></Lazy>
      </RequirePermission>
    ),
  },
];
