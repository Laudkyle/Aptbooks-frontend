import { createInvoiceTutorial } from './scripts/createInvoice.js';
import { addCustomerTutorial, issueInvoiceTutorial, receivePaymentTutorial } from './scripts/sales.js';
import { addVendorTutorial, payVendorTutorial, recordBillTutorial, recordExpenseTutorial } from './scripts/purchases.js';
import { chartOfAccountsTutorial, periodsTutorial, postJournalTutorial, statementsTutorial } from './scripts/accounting.js';
import { addBankAccountTutorial, importStatementTutorial, reconcileTutorial } from './scripts/banking.js';
import { setUpTaxTutorial, vatReturnTutorial } from './scripts/tax.js';
import { addStockItemTutorial, shopSaleTutorial, stockMovementTutorial } from './scripts/stock.js';
import { addEmployeeTutorial, runPayrollTutorial, setUpPayTutorial } from './scripts/people.js';
import { ageingTutorial, customerStatementTutorial } from './scripts/reports.js';
import {
  addUserTutorial, approveRequestTutorial, companySettingsTutorial, companySetupTutorial, createRoleTutorial, findYourWayTutorial, setUpApprovalsTutorial
} from './scripts/admin.js';

/** Every tutorial in the app, by area. Add a script to scripts/ and list it here. */
export const TUTORIAL_AREAS = [
  { title: 'Getting started', tutorials: [findYourWayTutorial, companySetupTutorial] },
  { title: 'Sales and customers', tutorials: [createInvoiceTutorial, issueInvoiceTutorial, addCustomerTutorial, receivePaymentTutorial] },
  { title: 'Purchases and vendors', tutorials: [addVendorTutorial, recordBillTutorial, payVendorTutorial, recordExpenseTutorial] },
  { title: 'Accounting', tutorials: [chartOfAccountsTutorial, postJournalTutorial, periodsTutorial, statementsTutorial] },
  { title: 'Banking', tutorials: [addBankAccountTutorial, importStatementTutorial, reconcileTutorial] },
  { title: 'Taxes', tutorials: [setUpTaxTutorial, vatReturnTutorial] },
  { title: 'Stock and shop', tutorials: [addStockItemTutorial, stockMovementTutorial, shopSaleTutorial] },
  { title: 'Staff and payroll', tutorials: [addEmployeeTutorial, setUpPayTutorial, runPayrollTutorial] },
  { title: 'Reports', tutorials: [ageingTutorial, customerStatementTutorial] },
  { title: 'Approvals', tutorials: [approveRequestTutorial, setUpApprovalsTutorial] },
  { title: 'Users and settings', tutorials: [addUserTutorial, createRoleTutorial, companySettingsTutorial] }
];

export const TUTORIALS = TUTORIAL_AREAS.flatMap((area) => area.tutorials);

/** A tutorial belongs to the page its first step opens. */
const pageOf = (tutorial) => tutorial.page ?? tutorial.steps[0].find.text;
export const tutorialsForPage = (pathname) => TUTORIALS.filter((tutorial) => pageOf(tutorial) === pathname);

/** Roughly how long it plays, from its captions. */
export function durationOf(tutorial) {
  const seconds = tutorial.steps.reduce((sum, step) => sum + Math.max(2.8, step.caption.length * 0.042 + 1.2), 0);
  const halves = Math.max(1, Math.round(seconds / 30));
  if (halves === 1) return 'About 30 seconds';
  return `About ${halves / 2} minute${halves === 2 ? '' : 's'}`.replace('1.5 minutes', '1½ minutes').replace('2.5', '2½').replace('3.5', '3½');
}
