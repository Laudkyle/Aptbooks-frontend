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
  GhanaCapitalAllowances,
  GhanaCit,
  GhanaCitComputation,
  GhanaComplianceOverview,
  GhanaEvatDevices,
  GhanaEvatDocumentDetail,
  GhanaEvatDocuments,
  GhanaEvatLogs,
  GhanaEvatOverview,
  GhanaEvatQueue,
  GhanaEvatSettings,
  GhanaImportedServiceDetail,
  GhanaImportedServices,
  GhanaIndustryProfiles,
  GhanaPartnerTaxProfiles,
  GhanaTaxCatalogProfiles,
  GhanaVatApportionment,
  GhanaVatOverview,
  GhanaVatReconciliation,
  GhanaVatReturn,
  GhanaWithholdingReturnDetail,
  ImportsHub,
  JournalCreate,
  JournalDetail,
  JournalList,
  PeriodClose,
  PeriodList,
  PnL,
  Reconciliation,
  TaxAdmin,
  TaxHub,
  TrialBalance,
  WithholdingCertificateCreate,
  WithholdingCertificateDetail,
  WithholdingOpenItemDetail,
  WithholdingRemittanceCreate,
  WithholdingRemittanceDetail,
  WithholdingWorkspace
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
    path: ROUTES.accountingTax,
    element: (
      <RequirePermission any={[PERMISSIONS.taxRead, PERMISSIONS.taxGhanaReadinessRead]}>
        <Lazy>
          <TaxHub />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.accountingTaxConfiguration,
    element: (
      <RequirePermission any={[PERMISSIONS.taxRead]}>
        <Lazy>
          <TaxAdmin />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.accountingTaxGhana,
    element: (
      <RequirePermission any={[PERMISSIONS.taxGhanaReadinessRead]}>
        <Lazy>
          <GhanaComplianceOverview />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.accountingTaxGhanaLedger,
    element: <Navigate to={`${ROUTES.accountingTax}?view=reports`} replace />,
  },
  {
    path: ROUTES.accountingTaxGhanaCatalogProfiles,
    element: (
      <RequirePermission any={[PERMISSIONS.taxRead]}>
        <Lazy>
          <GhanaTaxCatalogProfiles />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.accountingTaxGhanaPartnerProfiles,
    element: (
      <RequirePermission all={[PERMISSIONS.taxRead, PERMISSIONS.partnersRead]}>
        <Lazy>
          <GhanaPartnerTaxProfiles />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.accountingTaxGhanaVat,
    element: (
      <RequirePermission any={[PERMISSIONS.taxRead]}>
        <Lazy><GhanaVatOverview /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.accountingTaxGhanaVatReturn,
    element: (
      <RequirePermission any={[PERMISSIONS.taxRead]}>
        <Lazy><GhanaVatReturn /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.accountingTaxGhanaVatApportionment,
    element: (
      <RequirePermission any={[PERMISSIONS.taxRead]}>
        <Lazy><GhanaVatApportionment /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.accountingTaxGhanaImportedServices,
    element: (
      <RequirePermission any={[PERMISSIONS.taxRead]}>
        <Lazy><GhanaImportedServices /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.accountingTaxGhanaImportedServiceDetail(),
    element: (
      <RequirePermission any={[PERMISSIONS.taxRead]}>
        <Lazy><GhanaImportedServiceDetail /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.accountingTaxGhanaVatReconciliation,
    element: (
      <RequirePermission any={[PERMISSIONS.taxRead]}>
        <Lazy><GhanaVatReconciliation /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.accountingTaxGhanaWithholding,
    element: <Navigate to={ROUTES.accountingTaxWithholding} replace />,
  },
  {
    path: ROUTES.accountingTaxGhanaWithholdingEvents,
    element: <Navigate to={`${ROUTES.accountingTaxWithholding}?view=events`} replace />,
  },
  {
    path: ROUTES.accountingTaxGhanaWithholdingCertificates,
    element: <Navigate to={`${ROUTES.accountingTaxWithholding}?view=certificates`} replace />,
  },
  {
    path: ROUTES.accountingTaxGhanaWithholdingReturns,
    element: <Navigate to={`${ROUTES.accountingTaxWithholding}?view=returns`} replace />,
  },
  {
    path: ROUTES.accountingTaxGhanaWithholdingReturnDetail(),
    element: (
      <RequirePermission any={[PERMISSIONS.taxRead]}>
        <Lazy><GhanaWithholdingReturnDetail /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.accountingTaxGhanaWithholdingRemittances,
    element: <Navigate to={`${ROUTES.accountingTaxWithholding}?view=remittances`} replace />,
  },
  {
    path: ROUTES.accountingTaxGhanaWithholdingReconciliation,
    element: <Navigate to={`${ROUTES.accountingTaxWithholding}?view=reconciliation`} replace />,
  },
  {
    path: ROUTES.accountingTaxGhanaEvat,
    element: <RequirePermission any={[PERMISSIONS.fiscalizationRead]}><Lazy><GhanaEvatOverview /></Lazy></RequirePermission>,
  },
  {
    path: ROUTES.accountingTaxGhanaEvatDocuments,
    element: <RequirePermission any={[PERMISSIONS.fiscalizationRead]}><Lazy><GhanaEvatDocuments /></Lazy></RequirePermission>,
  },
  {
    path: ROUTES.accountingTaxGhanaEvatDocumentDetail(),
    element: <RequirePermission any={[PERMISSIONS.fiscalizationRead]}><Lazy><GhanaEvatDocumentDetail /></Lazy></RequirePermission>,
  },
  {
    path: ROUTES.accountingTaxGhanaEvatQueue,
    element: <RequirePermission any={[PERMISSIONS.fiscalizationRead]}><Lazy><GhanaEvatQueue /></Lazy></RequirePermission>,
  },
  {
    path: ROUTES.accountingTaxGhanaEvatDevices,
    element: <RequirePermission any={[PERMISSIONS.fiscalizationRead]}><Lazy><GhanaEvatDevices /></Lazy></RequirePermission>,
  },
  {
    path: ROUTES.accountingTaxGhanaEvatLogs,
    element: <RequirePermission any={[PERMISSIONS.fiscalizationRead]}><Lazy><GhanaEvatLogs /></Lazy></RequirePermission>,
  },
  {
    path: ROUTES.accountingTaxGhanaEvatSettings,
    element: <RequirePermission any={[PERMISSIONS.fiscalizationManage]}><Lazy><GhanaEvatSettings /></Lazy></RequirePermission>,
  },
  {
    path: ROUTES.accountingTaxGhanaCit,
    element: <RequirePermission any={[PERMISSIONS.taxGhanaCitRead]}><Lazy><GhanaCit /></Lazy></RequirePermission>,
  },
  {
    path: ROUTES.accountingTaxGhanaCitComputation(),
    element: <RequirePermission any={[PERMISSIONS.taxGhanaCitRead]}><Lazy><GhanaCitComputation /></Lazy></RequirePermission>,
  },
  {
    path: ROUTES.accountingTaxGhanaCapitalAllowances,
    element: <RequirePermission any={[PERMISSIONS.taxGhanaCitRead]}><Lazy><GhanaCapitalAllowances /></Lazy></RequirePermission>,
  },
  {
    path: ROUTES.accountingTaxGhanaIndustryProfile,
    element: <RequirePermission any={[PERMISSIONS.taxRead]}><Lazy><GhanaIndustryProfiles /></Lazy></RequirePermission>,
  },
  {
    path: ROUTES.accountingTaxWithholding,
    element: (
      <RequirePermission any={[PERMISSIONS.taxRead]}>
        <Lazy>
          <WithholdingWorkspace />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.accountingTaxWithholdingOpenItemDetail(),
    element: (
      <RequirePermission any={[PERMISSIONS.taxRead]}>
        <Lazy>
          <WithholdingOpenItemDetail />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.accountingTaxWithholdingRemittanceNew,
    element: (
      <RequirePermission any={[PERMISSIONS.taxManage]}>
        <Lazy>
          <WithholdingRemittanceCreate />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.accountingTaxWithholdingRemittanceDetail(),
    element: (
      <RequirePermission any={[PERMISSIONS.taxRead]}>
        <Lazy>
          <WithholdingRemittanceDetail />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.accountingTaxWithholdingCertificateNew,
    element: (
      <RequirePermission any={[PERMISSIONS.taxManage]}>
        <Lazy>
          <WithholdingCertificateCreate />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.accountingTaxWithholdingCertificateDetail(),
    element: (
      <RequirePermission any={[PERMISSIONS.taxRead]}>
        <Lazy>
          <WithholdingCertificateDetail />
        </Lazy>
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
