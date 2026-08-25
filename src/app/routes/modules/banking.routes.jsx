import { Navigate } from 'react-router-dom';
import { ROUTES } from '../../constants/routes.js';
import { PERMISSIONS } from '../../constants/permissions.js';
import { Lazy, RequirePermission, BankingWorkspaceLayout, TreasuryWorkspaceLayout } from '../route-elements.jsx';
import {
  AIClassificationPage, ApprovalBatchDetailPage, ApprovalBatchesPage, AutoReconciliationPage,
  AutomationOverview, BankAccountsPage, BankCashbookPage, BankMatchingRulesPage,
  BankReconciliationsPage, BankReconciliationDetailPage, BankStatementDetailPage, BankStatementStatusPage, BankStatementsPage,
  BankTransferDetailPage, BankTransfersPage, BankingOverview, CashForecastPage, ChequesPage,
  DocumentMatchingPage, PaymentRunDetailPage, PaymentRunsPage, RecurringTransactionsPage,
  SmartNotificationsPage, TreasuryControlsPage, TreasuryDashboardPage
} from '../lazy-pages.jsx';
const guarded=(element,any)=><RequirePermission any={any}><Lazy>{element}</Lazy></RequirePermission>;
export const bankingRoutes=[
  {
    path:ROUTES.banking,
    element:<RequirePermission any={[PERMISSIONS.bankingAccountsRead,PERMISSIONS.bankingStatementsRead,PERMISSIONS.bankingReconciliationsRead]}><BankingWorkspaceLayout/></RequirePermission>,
    children:[
      {index:true,element:guarded(<BankingOverview/>,[PERMISSIONS.bankingAccountsRead,PERMISSIONS.bankingStatementsRead,PERMISSIONS.bankingReconciliationsRead])},
      {path:ROUTES.bankingAccounts,element:guarded(<BankAccountsPage/>,[PERMISSIONS.bankingAccountsRead])},
      {path:ROUTES.bankingStatements,element:guarded(<BankStatementsPage/>,[PERMISSIONS.bankingStatementsRead])},
      {path:ROUTES.bankingStatementDetail(),element:guarded(<BankStatementDetailPage/>,[PERMISSIONS.bankingStatementsRead])},
      {path:ROUTES.bankingMatchingRules,element:guarded(<BankMatchingRulesPage/>,[PERMISSIONS.bankingMatchingRulesManage])},
      {path:ROUTES.bankingCashbook,element:guarded(<BankCashbookPage/>,[PERMISSIONS.bankingCashbookRead])},
      {path:ROUTES.bankingReconciliations,element:guarded(<BankReconciliationsPage/>,[PERMISSIONS.bankingReconciliationsRead])},
      {path:ROUTES.bankingReconciliationDetail(),element:guarded(<BankReconciliationDetailPage/>,[PERMISSIONS.bankingReconciliationsRead])},
      {path:ROUTES.bankingStatementStatusReport,element:guarded(<BankStatementStatusPage/>,[PERMISSIONS.bankingStatementsRead])},
    ]
  },
  {
    path:ROUTES.treasury,
    element:<RequirePermission any={[PERMISSIONS.bankingTreasuryRead,PERMISSIONS.bankingTreasuryManage,PERMISSIONS.bankingTreasuryApprove,PERMISSIONS.bankingTreasuryExecute]}><TreasuryWorkspaceLayout/></RequirePermission>,
    children:[
      {index:true,element:guarded(<TreasuryDashboardPage/>,[PERMISSIONS.bankingTreasuryRead])},
      {path:ROUTES.treasuryDashboard,element:<Navigate to={ROUTES.treasury} replace/>},
      {path:ROUTES.paymentRuns,element:guarded(<PaymentRunsPage/>,[PERMISSIONS.bankingTreasuryRead])},
      {path:ROUTES.paymentRunDetail(),element:guarded(<PaymentRunDetailPage/>,[PERMISSIONS.bankingTreasuryRead])},
      {path:ROUTES.bankTransfers,element:guarded(<BankTransfersPage/>,[PERMISSIONS.bankingTreasuryRead])},
      {path:ROUTES.bankTransferDetail(),element:guarded(<BankTransferDetailPage/>,[PERMISSIONS.bankingTreasuryRead])},
      {path:ROUTES.paymentApprovalBatches,element:guarded(<ApprovalBatchesPage/>,[PERMISSIONS.bankingTreasuryRead])},
      {path:ROUTES.paymentApprovalBatchDetail(),element:guarded(<ApprovalBatchDetailPage/>,[PERMISSIONS.bankingTreasuryRead])},
      {path:ROUTES.cheques,element:guarded(<ChequesPage/>,[PERMISSIONS.bankingTreasuryRead])},
      {path:ROUTES.cashForecast,element:guarded(<CashForecastPage/>,[PERMISSIONS.bankingTreasuryRead])},
      {path:ROUTES.treasuryControls,element:guarded(<TreasuryControlsPage/>,[PERMISSIONS.bankingTreasuryManage])},
    ]
  },
  {path:ROUTES.automation,element:guarded(<AutomationOverview/>,[PERMISSIONS.automationRead,PERMISSIONS.automationManage])},
  {path:ROUTES.automationRecurringTransactions,element:guarded(<RecurringTransactionsPage/>,[PERMISSIONS.automationRead,PERMISSIONS.automationManage])},
  {path:ROUTES.automationAutoReconciliation,element:guarded(<AutoReconciliationPage/>,[PERMISSIONS.automationRead,PERMISSIONS.automationManage,PERMISSIONS.automationRun])},
  {path:ROUTES.automationDocumentMatching,element:guarded(<DocumentMatchingPage/>,[PERMISSIONS.automationRead,PERMISSIONS.automationManage,PERMISSIONS.automationRun])},
  {path:ROUTES.automationAiClassification,element:guarded(<AIClassificationPage/>,[PERMISSIONS.automationRead,PERMISSIONS.automationManage])},
  {path:ROUTES.automationSmartNotifications,element:guarded(<SmartNotificationsPage/>,[PERMISSIONS.automationRead,PERMISSIONS.automationNotificationsManage,PERMISSIONS.automationManage])},
];
