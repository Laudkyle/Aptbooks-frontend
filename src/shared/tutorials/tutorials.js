import { createInvoiceTutorial } from './scripts/createInvoice.js';
import { addCustomerTutorial, issueInvoiceTutorial, receivePaymentTutorial } from './scripts/sales.js';
import { addVendorTutorial, payVendorTutorial, recordBillTutorial, recordExpenseTutorial } from './scripts/purchases.js';
import {
  creditNoteTutorial, quotationTutorial, refundCustomerTutorial, salesReturnTutorial, voidInvoiceTutorial
} from './scripts/salesDocuments.js';
import {
  advanceTutorial, debitNoteTutorial, orderGoodsTutorial, pettyCashTutorial, receiveGoodsTutorial, returnGoodsTutorial
} from './scripts/purchaseDocuments.js';
import { disputeTutorial, followUpTutorial, paymentPlanTutorial, paymentRemindersTutorial, writeOffTutorial } from './scripts/debts.js';
import { accountActivityTutorial, accrualsTutorial, exchangeRatesTutorial, importExportTutorial, ledgerCheckTutorial } from './scripts/ledger.js';
import {
  approvalBatchTutorial, bankTransferTutorial, cashForecastTutorial, chequesTutorial, matchingRulesTutorial, paymentRunTutorial, treasuryControlsTutorial
} from './scripts/treasury.js';
import {
  capitalAllowancesTutorial, corporateTaxTutorial, importedServicesTutorial, inputVatTutorial, payWithholdingTutorial, sendEvatTutorial, setUpEvatTutorial, taxProfileTutorial,
  withholdingCertificateTutorial, withholdingReturnTutorial
} from './scripts/ghanaTax.js';
import { chartOfAccountsTutorial, periodsTutorial, postJournalTutorial, statementsTutorial } from './scripts/accounting.js';
import { addBankAccountTutorial, importStatementTutorial, reconcileTutorial } from './scripts/banking.js';
import { setUpTaxTutorial, vatReturnTutorial } from './scripts/tax.js';
import { addStockItemTutorial, shopSaleTutorial, stockMovementTutorial } from './scripts/stock.js';
import { addEmployeeTutorial, runPayrollTutorial, setUpPayTutorial } from './scripts/people.js';
import { ageingTutorial, customerStatementTutorial } from './scripts/reports.js';
import {
  addUserTutorial, approveRequestTutorial, companySettingsTutorial, companySetupTutorial, createRoleTutorial, findYourWayTutorial, setUpApprovalsTutorial
} from './scripts/admin.js';
import {
  setUpInventoryTutorial, transferStockTutorial, countStockTutorial, reserveStockTutorial, reorderStockTutorial, trackBatchesTutorial
} from './scripts/inventory.js';
import {
  setUpShopTutorial, shopReturnTutorial, onlineOrderTutorial, promotionTutorial
} from './scripts/shop.js';
import {
  assetCategoryTutorial, registerAssetTutorial, depreciationTutorial, disposeAssetTutorial, changeAssetTutorial
} from './scripts/assets.js';
import {
  setUpStaffTutorial, payePensionsTutorial, leaveTutorial
} from './scripts/staff.js';
import {
  budgetTutorial, forecastTutorial, centersProjectsTutorial, allocationTutorial, kpiTutorial, savedReportTutorial, dashboardTutorial, vendorTaxFormsTutorial
} from './scripts/planning.js';
import {
  connectSystemsTutorial, dimensionSecurityTutorial, printedDocumentsTutorial, secureAccountTutorial, uploadDocumentTutorial
} from './scripts/setup.js';
import {
  recurringTutorial, autoMatchTutorial, classifyTutorial, smartNotificationsTutorial
} from './scripts/automation.js';
import {
  leaseTutorial, contractRevenueTutorial, creditLossTutorial, deferredTaxTutorial
} from './scripts/compliance.js';

/** Every tutorial in the app, by area. Add a script to scripts/ and list it here. */
export const TUTORIAL_AREAS = [
  { title: 'Getting started', tutorials: [findYourWayTutorial, companySetupTutorial, secureAccountTutorial] },
  { title: 'Sales and customers', tutorials: [
    createInvoiceTutorial, issueInvoiceTutorial, addCustomerTutorial, receivePaymentTutorial, quotationTutorial, creditNoteTutorial, voidInvoiceTutorial, salesReturnTutorial,
    refundCustomerTutorial
  ] },
  { title: 'Purchases and vendors', tutorials: [addVendorTutorial, recordBillTutorial, payVendorTutorial, recordExpenseTutorial, orderGoodsTutorial, receiveGoodsTutorial, debitNoteTutorial,
    returnGoodsTutorial, pettyCashTutorial, advanceTutorial
  ] },
  { title: 'Customers who owe you', tutorials: [followUpTutorial, paymentRemindersTutorial, paymentPlanTutorial, disputeTutorial, writeOffTutorial] },
  { title: 'Accounting', tutorials: [
    chartOfAccountsTutorial, postJournalTutorial, periodsTutorial, statementsTutorial, accountActivityTutorial, exchangeRatesTutorial, accrualsTutorial, ledgerCheckTutorial,
    importExportTutorial
  ] },
  { title: 'Banking', tutorials: [addBankAccountTutorial, importStatementTutorial, reconcileTutorial, bankTransferTutorial, paymentRunTutorial, chequesTutorial,
    approvalBatchTutorial, matchingRulesTutorial, cashForecastTutorial, treasuryControlsTutorial
  ] },
  { title: 'Taxes', tutorials: [
    setUpTaxTutorial, taxProfileTutorial, vatReturnTutorial, inputVatTutorial, importedServicesTutorial, withholdingCertificateTutorial, payWithholdingTutorial, withholdingReturnTutorial,
    corporateTaxTutorial, capitalAllowancesTutorial, setUpEvatTutorial, sendEvatTutorial
  ] },
  { title: 'Stock', tutorials: [addStockItemTutorial, stockMovementTutorial,
    setUpInventoryTutorial, transferStockTutorial, countStockTutorial, reserveStockTutorial, reorderStockTutorial, trackBatchesTutorial
  ] },
  { title: 'Fixed assets', tutorials: [
    assetCategoryTutorial, registerAssetTutorial, depreciationTutorial, disposeAssetTutorial, changeAssetTutorial
  ] },
  { title: 'Staff and payroll', tutorials: [addEmployeeTutorial, setUpPayTutorial, runPayrollTutorial,
    setUpStaffTutorial, payePensionsTutorial, leaveTutorial
  ] },
  { title: 'Shop', tutorials: [shopSaleTutorial,
    setUpShopTutorial, shopReturnTutorial, onlineOrderTutorial, promotionTutorial
  ] },
  { title: 'Planning', tutorials: [
    budgetTutorial, forecastTutorial, centersProjectsTutorial, allocationTutorial, kpiTutorial, savedReportTutorial, dashboardTutorial, vendorTaxFormsTutorial
  ] },
  { title: 'Automation', tutorials: [
    recurringTutorial, autoMatchTutorial, classifyTutorial, smartNotificationsTutorial
  ] },
  { title: 'Compliance', tutorials: [
    leaseTutorial, contractRevenueTutorial, creditLossTutorial, deferredTaxTutorial
  ] },
  { title: 'Reports', tutorials: [ageingTutorial, customerStatementTutorial] },
  { title: 'Approvals', tutorials: [approveRequestTutorial, setUpApprovalsTutorial,
    uploadDocumentTutorial
  ] },
  { title: 'Users and settings', tutorials: [addUserTutorial, createRoleTutorial, companySettingsTutorial, printedDocumentsTutorial, dimensionSecurityTutorial, connectSystemsTutorial] }
];

export const TUTORIALS = TUTORIAL_AREAS.flatMap((area) => area.tutorials);

/** A tutorial belongs to the page its first step opens. */
const pageOf = (tutorial) => tutorial.page ?? tutorial.steps[0].find.text;

/** What tutorialIndex.js holds: enough to offer a tutorial without loading its script. */
export const indexTutorials = () => TUTORIALS.map((tutorial) => ({
  id: tutorial.id, title: tutorial.title, page: pageOf(tutorial), permissions: tutorial.permissions
}));

/** Roughly how long it plays, from its captions. */
export function durationOf(tutorial) {
  const seconds = tutorial.steps.reduce((sum, step) => sum + Math.max(2.8, step.caption.length * 0.042 + 1.2), 0);
  const halves = Math.max(1, Math.round(seconds / 30));
  if (halves === 1) return 'About 30 seconds';
  return `About ${halves / 2} minute${halves === 2 ? '' : 's'}`.replace('1.5 minutes', '1½ minutes').replace('2.5', '2½').replace('3.5', '3½');
}
