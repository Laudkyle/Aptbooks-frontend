import { PERMISSIONS } from '../../../app/constants/permissions.js';
import { ROUTES } from '../../../app/constants/routes.js';
import { endpoints } from '../../api/endpoints.js';
import { accounts, currency, customers, get, id, isoDay, now, patch, post, practice } from '../sampleData.js';
import { button, buttonWith, field, inRow, row, sideLink, tab, textOf, within } from '../tutorialEngine.js';

const { ar, transactions } = endpoints.modules;
const customer = customers[1];
const overdue = {
  id: id('invoice-overdue'), invoice_no: 'INV-0009', customer_id: customer.id, customer_name: customer.name, status: 'issued',
  total: 600, outstanding: 600, invoice_date: isoDay(-60), due_date: isoDay(-30), currency_code: 'GHS'
};
const invoiceList = () => get(transactions.invoices.list(), () => [overdue]);
const SOURCE = `invoice:${overdue.id}`;
const user = { id: id('user'), full_name: 'Kofi Owusu', email: 'kofi@example.com', status: 'active' };
const document = () => ({ entity_type: 'invoice', entity_id: overdue.id, document_no: overdue.invoice_no, partner_id: customer.id, partner_name: customer.name, currency_code: currency() });

export const followUpTutorial = {
  id: 'follow-up-overdue',
  title: 'Follow up overdue customers',
  summary: 'See who is late and open a case so someone chases it.',
  permissions: [PERMISSIONS.collectionsRead, PERMISSIONS.collectionsManage],
  createPractice() {
    let record = null;
    const { collections } = ar;
    return practice([
      get(collections.queue(), () => ({ data: [{ partnerId: customer.id, partnerName: customer.name, openInvoices: 1, amountDue: 600, earliestDueDate: overdue.due_date, maxDaysPastDue: 30 }] })),
      get(collections.cases(), () => ({ data: record ? [record] : [] })),
      get(endpoints.core.users?.list ?? '/core/users', () => [user]),
      post(collections.cases(), (body) => {
        record = { id: id('case'), ...body, partner_name: customer.name, assigned_to_user_name: user.full_name, status: 'open', opened_at: now(), created_at: now(), updated_at: now() };
        return { data: record };
      }),
      patch(collections.case(id('case')), (body) => { record = { ...record, ...body, updated_at: now() }; return { data: record }; })
    ]);
  },
  tryIt: { label: 'Open my overdue customers', to: ROUTES.arCollections },
  doneMessage: 'You have seen how to follow up a late customer. Close the case when they have paid.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.arCollections), caption: 'Open Collections from the side menu.' },
    { do: 'point', find: row(customer.name), caption: 'The queue shows every customer with overdue invoices, how much they owe and how late they are.' },
    { do: 'click', find: button('Cases'), caption: 'Open Cases to give the work to someone.' },
    { do: 'click', find: button('New case'), caption: 'Click New case.' },
    { do: 'choose', find: field('Customer'), value: customer.id, caption: 'Choose the customer.' },
    { do: 'choose', find: field('Assigned user'), value: user.id, caption: 'Choose who will follow up.' },
    { do: 'type', find: field('Notes'), value: 'Call them on Monday about INV-0009', caption: 'Write what needs to be done.' },
    { do: 'click', find: button('Create case'), caption: 'Click Create case.' },
    { do: 'click', find: inRow(customer.name, button('Start work')), caption: 'When you begin, click Start work.' },
    { do: 'click', find: inRow(customer.name, button('Mark resolved')), caption: 'When the customer has paid or agreed a plan, click Mark resolved.' },
    { do: 'point', find: inRow(customer.name, button('Close case')), caption: 'The case is resolved. Close it when nothing is left to do.' }
  ]
};

export const paymentRemindersTutorial = {
  id: 'payment-reminders',
  title: 'Send payment reminders',
  summary: 'Write a reminder, decide when it goes out and email it to late customers.',
  permissions: [PERMISSIONS.collectionsRead, PERMISSIONS.collectionsManage],
  createPractice() {
    let template = null;
    let rule = null;
    let run = null;
    const { collections } = ar;
    const item = () => ({
      id: id('reminder'), partner_id: customer.id, partner_name: customer.name, partner_email: customer.email, invoice_id: overdue.id, days_past_due: 30, amount_due: 600,
      status: run.status === 'completed' ? 'sent' : 'pending', message_preview: { channel: 'email', subject: template.subject, body: template.body }
    });
    return practice([
      get(collections.dunningTemplates, () => ({ data: template ? [template] : [] })),
      post(collections.dunningTemplates, (body) => { template = { ...body, id: id('template') }; return { data: template }; }),
      get(collections.dunningRules, () => ({ data: rule ? [rule] : [] })),
      post(collections.dunningRules, (body) => { rule = { ...body, id: id('rule'), template_name: template.name }; return { data: rule }; }),
      get(collections.dunningRuns, () => ({ data: run ? [run] : [] })),
      post(collections.dunningRuns, () => { run = { id: id('run'), rule_id: rule.id, rule_name: rule.name, status: 'generated', run_at: now(), created_at: now() }; return { data: { ...run, items: [item()] } }; }),
      get(collections.dunningRun(id('run')), () => ({ data: { ...run, items: [item()] } })),
      post(collections.dunningRunSend(id('run')), () => { run = { ...run, status: 'completed' }; return { data: { sent: 1, failed: 0, missingEmail: 0 } }; })
    ]);
  },
  tryIt: { label: 'Set up my reminders', to: ROUTES.arDunning },
  doneMessage: 'You have seen how to send reminders. You only set up the message and the rule once. After that, click Run whenever you want to send them.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.arDunning), caption: 'Open Dunning from the side menu. This is where reminders are sent.' },
    { do: 'click', find: within('Templates', button('New')), caption: 'First, write the message. Click New under Templates.' },
    { do: 'type', find: field('Template name'), value: 'Friendly reminder', caption: 'Name the message.' },
    { do: 'type', find: field('Subject'), value: 'Your invoice {{invoice_no}} is due', caption: 'Write the email subject. {{invoice_no}} is replaced with the real invoice number.' },
    { do: 'type', find: field('Message body'), value: 'Dear {{customer_name}}, {{amount_due}} is still unpaid. Please pay when you can.', caption: 'Write the message. The customer\'s name and the amount are filled in for each customer.' },
    { do: 'click', find: button('Save template'), caption: 'Click Save template.' },
    { do: 'click', find: within('Rules', button('New')), caption: 'Next, decide when it is sent. Click New under Rules.' },
    { do: 'type', find: field('Rule name'), value: 'One week late', caption: 'Name the rule.' },
    { do: 'type', find: field('Start days past due'), value: 7, caption: 'Enter how many days late an invoice must be.' },
    { do: 'choose', find: field('Template'), value: id('template'), caption: 'Choose the message to send.' },
    { do: 'click', find: button('Save rule'), caption: 'Click Save rule.' },
    { do: 'click', find: button('Run'), needs: PERMISSIONS.collectionsDunningRun, caption: 'Click Run to find everyone who should get a reminder today.' },
    { do: 'choose', find: field('Rule'), value: id('rule'), caption: 'Choose the rule.' },
    { do: 'click', find: button('Run now'), caption: 'Click Run now. Nothing is sent yet.' },
    { do: 'click', find: button('View reminders'), caption: 'Open the run to check who is on the list.' },
    { do: 'click', find: button('Send 1 by email'), caption: 'Click Send to email them.' },
    { do: 'click', find: button('Send'), caption: 'Confirm to send.' },
    { do: 'point', find: row(customer.name), caption: 'The reminder is marked as sent.' }
  ]
};

export const paymentPlanTutorial = {
  id: 'payment-plan',
  title: 'Set up a payment plan',
  summary: 'Let a customer pay an invoice in parts.',
  permissions: [PERMISSIONS.paymentPlansRead, PERMISSIONS.paymentPlansManage],
  createPractice() {
    let plan = null;
    let paid = 0;
    const { paymentPlans } = ar;
    const present = () => ({
      ...document(), ...plan, id: id('plan'), status: 'active', created_at: now(),
      installments: [0, 1, 2].map((index) => ({ id: id(`installment-${index}`), due_date: isoDay(30 * index), amount: 200, status: index < paid ? 'paid' : 'due' }))
    });
    return practice([
      invoiceList(),
      get(paymentPlans.list(), () => ({ data: plan ? [present()] : [] })),
      get(paymentPlans.detail(id('plan')), () => ({ data: present() })),
      post(paymentPlans.create, (body) => { plan = body; return { data: present() }; }),
      post(paymentPlans.markInstallmentPaid(id('plan'), id('installment-0')), () => { paid = 1; return { data: present() }; })
    ]);
  },
  tryIt: { label: 'Set up a real plan', to: ROUTES.arPaymentPlans },
  doneMessage: 'You have seen how to set up a payment plan. Also record each payment as a customer receipt, so it reaches your books.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.arPaymentPlans), caption: 'Open Payment Plans from the side menu.' },
    { do: 'click', find: button('New plan'), caption: 'Click New plan.' },
    { do: 'choose', find: field('Customer'), value: customer.id, caption: 'Choose the customer.' },
    { do: 'choose', find: field('Source document'), value: SOURCE, caption: 'Choose the invoice. What is still owed fills in as the total.' },
    { do: 'type', find: field('Start date'), value: isoDay(), caption: 'Set when the first part is due.' },
    { do: 'choose', find: field('Frequency'), value: 'monthly', caption: 'Choose how often they pay.' },
    { do: 'type', find: field('Installment count'), value: 3, caption: 'Enter how many parts to split it into.' },
    { do: 'click', find: button('Create plan'), caption: 'Click Create plan.' },
    { do: 'click', find: inRow('INV-0009', buttonWith('INV-0009')), caption: 'Click the plan to see each payment.' },
    { do: 'choose', find: field('Installment'), value: id('installment-0'), caption: 'When a payment comes in, choose it here.' },
    { do: 'type', find: field('Settlement reference'), value: 'RCT-0012', caption: 'Enter the receipt number.' },
    { do: 'click', find: button('Mark paid'), caption: 'Click Mark paid.' },
    { do: 'point', find: textOf('Installment 1'), caption: 'The first payment is marked as paid.' }
  ]
};

export const disputeTutorial = {
  id: 'handle-dispute',
  title: 'Handle a disputed invoice',
  summary: 'Record that a customer disagrees with an invoice, and close it when it is settled.',
  permissions: [PERMISSIONS.disputesRead, PERMISSIONS.disputesManage],
  createPractice() {
    let dispute = null;
    const { disputes } = ar;
    return practice([
      invoiceList(),
      get(disputes.reasonCodes, () => ({ data: [{ id: id('reason'), code: 'PRICE', description: 'Wrong price', is_active: true }] })),
      get(disputes.list(), () => ({ data: dispute ? [dispute] : [] })),
      post(disputes.create, (body) => { dispute = { ...document(), id: id('dispute'), status: 'open', reason_code: body.reason_code, notes: body.notes, opened_at: now() }; return { data: dispute }; }),
      post(disputes.resolve(id('dispute')), () => { dispute = { ...dispute, status: 'resolved', resolved_at: now() }; return { data: dispute }; })
    ]);
  },
  tryIt: { label: 'Log a real dispute', to: ROUTES.arDisputes },
  doneMessage: 'You have seen how to handle a dispute. If the customer was right, also issue a credit note on the invoice.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.arDisputes), caption: 'Open Disputes from the side menu.' },
    { do: 'click', find: button('New dispute'), caption: 'Click New dispute when a customer says an invoice is wrong.' },
    { do: 'choose', find: field('Customer'), value: customer.id, caption: 'Choose the customer.' },
    { do: 'choose', find: field('Source document'), value: SOURCE, caption: 'Choose the invoice they disagree with.' },
    { do: 'choose', find: field('Reason code'), value: 'PRICE', caption: 'Choose the reason. You can add your own reasons on the Reason codes tab.' },
    { do: 'type', find: field('Notes'), value: 'They were quoted 550, not 600', caption: 'Write what the customer said.' },
    { do: 'click', find: button('Create dispute'), caption: 'Click Create dispute. No reminders go out for this invoice while the dispute is open.' },
    { do: 'click', find: inRow('INV-0009', button('Resolve')), caption: 'When it is settled, click Resolve.' },
    { do: 'click', find: button('Resolve'), caption: 'Confirm to resolve it.' },
    { do: 'point', find: row('INV-0009'), caption: 'The dispute is resolved.' }
  ]
};

export const writeOffTutorial = {
  id: 'write-off-debt',
  title: 'Write off a bad debt',
  summary: 'Remove an amount you know a customer will never pay.',
  permissions: [PERMISSIONS.writeoffsRead, PERMISSIONS.writeoffsManage],
  createPractice() {
    let writeoff = null;
    let settings = { ar_bad_debt_expense_account_id: null, ap_writeoff_income_account_id: null };
    const { writeoffs } = ar;
    const move = (status) => () => { writeoff = { ...writeoff, status }; return { data: writeoff }; };
    return practice([
      invoiceList(),
      get(writeoffs.reasonCodes, () => ({ data: [{ id: id('reason'), code: 'CLOSED', description: 'Customer closed down', is_active: true }] })),
      get(writeoffs.settings, () => settings),
      { method: 'put', path: writeoffs.settings, reply: (body) => { settings = body; return settings; } },
      { method: 'post', path: writeoffs.settings, reply: (body) => { settings = body; return settings; } },
      get(writeoffs.list(), () => ({ data: writeoff ? [writeoff] : [] })),
      post(writeoffs.create, (body) => { writeoff = { ...document(), id: id('writeoff'), amount: body.amount, reason_code: body.reason_code, status: 'draft', created_at: now() }; return { data: writeoff }; }),
      post(writeoffs.submit(id('writeoff')), move('submitted')),
      post(writeoffs.approve(id('writeoff')), move('approved')),
      post(writeoffs.post(id('writeoff')), move('posted'))
    ]);
  },
  tryIt: { label: 'Open my write-offs', to: ROUTES.arWriteoffs },
  doneMessage: 'You have seen how to write off a debt. The cost is in your books and the customer no longer owes it.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.arWriteoffs), caption: 'Open Write-offs from the side menu.' },
    { do: 'click', find: button('Settings'), caption: 'The first time only, open Settings.' },
    { do: 'choose', find: field('AR bad debt expense account'), value: accounts.badDebts.id, caption: 'Choose the account where lost debts are recorded.' },
    { do: 'click', find: button('Save'), caption: 'Click Save.' },
    { do: 'click', find: tab('Write-offs'), caption: 'Go back to Write-offs.' },
    { do: 'click', find: button('New write-off'), caption: 'Click New write-off.' },
    { do: 'choose', find: field('Customer'), value: customer.id, caption: 'Choose the customer.' },
    { do: 'choose', find: field('Source document'), value: SOURCE, caption: 'Choose the invoice. What is still owed fills in.' },
    { do: 'choose', find: field('Reason code'), value: 'CLOSED', caption: 'Choose the reason.' },
    { do: 'click', find: button('Create write-off'), caption: 'Click Create write-off.' },
    { do: 'click', find: inRow('INV-0009', button('Submit for approval')), caption: 'Send it for approval.' },
    { do: 'click', find: inRow('INV-0009', button('Approve')), needs: PERMISSIONS.writeoffsApprove, caption: 'The approver clicks Approve.' },
    { do: 'click', find: button('Approve'), caption: 'They confirm the approval.' },
    { do: 'click', find: inRow('INV-0009', button('Post')), caption: 'Click Post to record it in your books.' },
    { do: 'click', find: button('Post'), caption: 'Confirm to post.' },
    { do: 'point', find: row('INV-0009'), caption: 'The debt is written off.' }
  ]
};
