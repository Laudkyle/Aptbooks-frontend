import { ROUTES } from "../../constants/routes.js";
import { Navigate } from "react-router-dom";
import { PERMISSIONS } from "../../constants/permissions.js";
import { Lazy, RequirePermission } from "../route-elements.jsx";
import {
  AccountCreate,
  AccountDetail,
  AccountList,
  AccrualCreate,
  AccrualsHub,
  BalanceByAccount,
  BalanceSheet,
  Cashflow,
  ChangesInEquity,
  ExportsHub,
  FxRates,
  ImportsHub,
  JournalCreate,
  JournalDetail,
  JournalList,
  PeriodClose,
  PeriodList,
  PnL,
  Reconciliation,
  TrialBalance,
} from "../lazy-pages.jsx";

// Phase 4 — Accounting
export const accountingRoutes = [
  {
    path: ROUTES.accountingCoa,
    element: (
      <RequirePermission any={[PERMISSIONS.accountingCoaRead]}>
        <Lazy><AccountList /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.accountingCoaNew,
    element: (
      <RequirePermission any={[PERMISSIONS.accountingCoaManage]}>
        <Lazy><AccountCreate /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.accountingCoaDetail(),
    element: (
      <RequirePermission any={[PERMISSIONS.accountingCoaRead]}>
        <Lazy><AccountDetail /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.accountingCoaEdit(),
    element: (
      <RequirePermission any={[PERMISSIONS.accountingCoaManage]}>
        <Lazy><AccountDetail mode="edit" /></Lazy>
      </RequirePermission>
    ),
  },

  {
    path: ROUTES.accountingPeriods,
    element: (
      <RequirePermission any={[PERMISSIONS.accountingPeriodRead]}>
        <Lazy><PeriodList /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.accountingPeriodClose(),
    element: (
      <RequirePermission any={[PERMISSIONS.accountingPeriodClose]}>
        <Lazy><PeriodClose /></Lazy>
      </RequirePermission>
    ),
  },

  {
    path: ROUTES.accountingJournals,
    element: (
      <RequirePermission all={[PERMISSIONS.accountingJournalRead, PERMISSIONS.accountingPeriodRead]}>
        <Lazy><JournalList /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.accountingJournalNew,
    element: (
      <RequirePermission all={[PERMISSIONS.accountingJournalCreate, PERMISSIONS.accountingPeriodRead, PERMISSIONS.accountingCoaRead]}>
        <Lazy><JournalCreate /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.accountingJournalDetail(),
    element: (
      <RequirePermission any={[PERMISSIONS.accountingJournalRead]}>
        <Lazy><JournalDetail /></Lazy>
      </RequirePermission>
    ),
  },

  {
    path: ROUTES.accountingTrialBalance,
    element: (
      <RequirePermission all={[PERMISSIONS.accountingBalancesRead, PERMISSIONS.accountingPeriodRead]}>
        <Lazy><TrialBalance /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.accountingAccountActivity,
    element: (
      <RequirePermission all={[PERMISSIONS.accountingBalancesRead, PERMISSIONS.accountingPeriodRead]}>
        <Lazy><BalanceByAccount /></Lazy>
      </RequirePermission>
    ),
  },

  {
    path: ROUTES.accountingPnL,
    element: (
      <RequirePermission all={[PERMISSIONS.accountingBalancesRead, PERMISSIONS.accountingPeriodRead]}>
        <Lazy><PnL /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.accountingBalanceSheet,
    element: (
      <RequirePermission all={[PERMISSIONS.accountingBalancesRead, PERMISSIONS.accountingPeriodRead]}>
        <Lazy><BalanceSheet /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.accountingCashflow,
    element: (
      <RequirePermission all={[PERMISSIONS.accountingBalancesRead, PERMISSIONS.accountingPeriodRead]}>
        <Lazy><Cashflow /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.accountingChangesEquity,
    element: (
      <RequirePermission all={[PERMISSIONS.accountingBalancesRead, PERMISSIONS.accountingPeriodRead]}>
        <Lazy><ChangesInEquity /></Lazy>
      </RequirePermission>
    ),
  },

  {
    path: ROUTES.accountingExports,
    element: (
      <RequirePermission all={[PERMISSIONS.accountingExportsRun, PERMISSIONS.accountingPeriodRead]}>
        <Lazy><ExportsHub /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.accountingImports,
    element: (
      <RequirePermission any={[PERMISSIONS.accountingImportsRun]}>
        <Lazy><ImportsHub /></Lazy>
      </RequirePermission>
    ),
  },

  {
    path: ROUTES.accountingFx,
    element: (
      <RequirePermission any={[PERMISSIONS.accountingFxRead]}>
        <Lazy><FxRates /></Lazy>
      </RequirePermission>
    ),
  },

  {
    path: ROUTES.accountingAccruals,
    element: (
      <RequirePermission any={[PERMISSIONS.accountingAccrualsRead]}>
        <Lazy><AccrualsHub /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.accountingAccrualNew,
    element: (
      <RequirePermission any={[PERMISSIONS.accountingAccrualsManage]}>
        <Lazy><AccrualCreate /></Lazy>
      </RequirePermission>
    ),
  },

  {
    path: ROUTES.accountingReconciliation,
    element: (
      <RequirePermission all={[PERMISSIONS.accountingReconcileRun, PERMISSIONS.accountingPeriodRead]}>
        <Lazy><Reconciliation /></Lazy>
      </RequirePermission>
    ),
  },
];
