import { ROUTES } from "../../constants/routes.js";
import { PERMISSIONS } from "../../constants/permissions.js";
import { Lazy, RequirePermission } from "../route-elements.jsx";
import {
  AIClassificationPage,
  ApprovalBatchDetailPage,
  ApprovalBatchesPage,
  AutoReconciliationPage,
  AutomationOverview,
  BankAccountsPage,
  BankCashbookPage,
  BankMatchingRulesPage,
  BankReconciliationsPage,
  BankStatementDetailPage,
  BankStatementsPage,
  BankTransferDetailPage,
  BankTransfersPage,
  BankingOverview,
  CashForecastPage,
  ChequesPage,
  DocumentMatchingPage,
  PaymentRunDetailPage,
  PaymentRunsPage,
  RecurringTransactionsPage,
  SmartNotificationsPage,
  TreasuryDashboardPage,
  TreasuryOverview
} from "../lazy-pages.jsx";

// Phase 8 — Banking
export const bankingRoutes = [
  {
    path: ROUTES.banking,
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.bankingAccountsRead,
          PERMISSIONS.bankingStatementsRead,
        ]}
      >
        <Lazy>
          <BankingOverview />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.bankingAccounts,
    element: (
      <RequirePermission any={[PERMISSIONS.bankingAccountsRead]}>
        <Lazy>
          <BankAccountsPage />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.bankingStatements,
    element: (
      <RequirePermission any={[PERMISSIONS.bankingStatementsRead]}>
        <Lazy>
          <BankStatementsPage />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.bankingStatementDetail(),
    element: (
      <RequirePermission any={[PERMISSIONS.bankingStatementsRead]}>
        <Lazy>
          <BankStatementDetailPage />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.bankingMatchingRules,
    element: (
      <RequirePermission any={[PERMISSIONS.bankingMatchingRulesManage]}>
        <Lazy>
          <BankMatchingRulesPage />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.bankingCashbook,
    element: (
      <RequirePermission any={[PERMISSIONS.bankingCashbookRead]}>
        <Lazy>
          <BankCashbookPage />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.bankingReconciliations,
    element: (
      <RequirePermission any={[PERMISSIONS.bankingReconciliationsRead]}>
        <Lazy>
          <BankReconciliationsPage />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.treasury,
    element: (
      <RequirePermission any={[PERMISSIONS.bankingTreasuryRead]}>
        <Lazy>
          <TreasuryOverview />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.treasuryDashboard,
    element: (
      <RequirePermission any={[PERMISSIONS.bankingTreasuryRead]}>
        <Lazy>
          <TreasuryDashboardPage />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.paymentRuns,
    element: (
      <RequirePermission any={[PERMISSIONS.bankingTreasuryRead]}>
        <Lazy>
          <PaymentRunsPage />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.paymentRunDetail(),
    element: (
      <RequirePermission any={[PERMISSIONS.bankingTreasuryRead]}>
        <Lazy>
          <PaymentRunDetailPage />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.bankTransfers,
    element: (
      <RequirePermission any={[PERMISSIONS.bankingTreasuryRead]}>
        <Lazy>
          <BankTransfersPage />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.bankTransferDetail(),
    element: (
      <RequirePermission any={[PERMISSIONS.bankingTreasuryRead]}>
        <Lazy>
          <BankTransferDetailPage />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.paymentApprovalBatches,
    element: (
      <RequirePermission any={[PERMISSIONS.bankingTreasuryRead]}>
        <Lazy>
          <ApprovalBatchesPage />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.paymentApprovalBatchDetail(),
    element: (
      <RequirePermission any={[PERMISSIONS.bankingTreasuryRead]}>
        <Lazy>
          <ApprovalBatchDetailPage />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.cheques,
    element: (
      <RequirePermission any={[PERMISSIONS.bankingTreasuryRead]}>
        <Lazy>
          <ChequesPage />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.cashForecast,
    element: (
      <RequirePermission any={[PERMISSIONS.bankingTreasuryRead]}>
        <Lazy>
          <CashForecastPage />
        </Lazy>
      </RequirePermission>
    ),
  },

  {
    path: ROUTES.automation,
    element: (
      <RequirePermission any={[PERMISSIONS.automationRead, PERMISSIONS.automationManage]}>
        <Lazy>
          <AutomationOverview />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.automationRecurringTransactions,
    element: (
      <RequirePermission any={[PERMISSIONS.automationRead, PERMISSIONS.automationManage]}>
        <Lazy>
          <RecurringTransactionsPage />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.automationAutoReconciliation,
    element: (
      <RequirePermission any={[PERMISSIONS.automationRead, PERMISSIONS.automationManage, PERMISSIONS.automationRun]}>
        <Lazy>
          <AutoReconciliationPage />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.automationDocumentMatching,
    element: (
      <RequirePermission any={[PERMISSIONS.automationRead, PERMISSIONS.automationManage, PERMISSIONS.automationRun]}>
        <Lazy>
          <DocumentMatchingPage />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.automationAiClassification,
    element: (
      <RequirePermission any={[PERMISSIONS.automationRead, PERMISSIONS.automationManage]}>
        <Lazy>
          <AIClassificationPage />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.automationSmartNotifications,
    element: (
      <RequirePermission any={[PERMISSIONS.automationRead, PERMISSIONS.automationNotificationsManage, PERMISSIONS.automationManage]}>
        <Lazy>
          <SmartNotificationsPage />
        </Lazy>
      </RequirePermission>
    ),
  },
];
