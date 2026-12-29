import { PERMISSIONS } from '../../../app/constants/permissions.js';
import { ROUTES } from '../../../app/constants/routes.js';
import { bankAccounts, get, id, isoDay, now, post, practice } from '../sampleData.js';
import { button, field, inRow, pageLink, row, sideLink, textOf } from '../tutorialEngine.js';

const BASE = '/modules/automation';
const wrap = (data) => ({ data });
const openPage = (route, caption) => [
  { do: 'click', find: sideLink(ROUTES.automation), caption: 'Open Automation from the side menu.' },
  { do: 'click', find: pageLink(route), caption }
];

export const recurringTutorial = {
  id: 'recurring-transaction',
  title: 'Set up a recurring transaction',
  summary: 'Repeat a journal, such as monthly rent, without typing it again.',
  page: ROUTES.automationRecurringTransactions,
  permissions: [PERMISSIONS.automationRecurringRead, PERMISSIONS.automationRecurringManage],
  createPractice() {
    const path = `${BASE}/recurring-transactions`;
    const journal = { id: id('rent-journal'), entry_no: 'JE-0021', memo: 'Monthly rent', status: 'posted', entry_date: isoDay(-20) };
    let schedule = null;
    return practice([
      get('/core/accounting/journals', () => wrap([journal])),
      get(path, () => wrap(schedule ? [schedule] : [])),
      post(path, (body) => {
        schedule = {
          id: id('recurring'), code: body.code, name: body.name, description: body.description, source_type: body.sourceType, source_journal_id: body.sourceJournalId,
          schedule_type: body.scheduleType, interval_days: null, start_date: body.startDate, next_run_date: body.startDate, auto_post: body.autoPost, is_enabled: true, created_at: now()
        };
        return wrap(schedule);
      })
    ]);
  },
  tryIt: { label: 'Set up a real one', to: ROUTES.automationRecurringTransactions },
  doneMessage: 'You have seen how to repeat a journal. Use the buttons on its row to run it now or turn it off.',
  steps: [
    ...openPage(ROUTES.automationRecurringTransactions, 'Choose Recurring Transactions.'),
    { do: 'click', find: button('New recurring transaction'), caption: 'Click New recurring transaction.' },
    { do: 'type', find: field('Code'), value: 'RENT', caption: 'Enter a short code.' },
    { do: 'type', find: field('Name'), value: 'Monthly rent', caption: 'Name it.' },
    { do: 'choose', find: field('Journal to repeat'), value: id('rent-journal'), caption: 'Choose the posted journal to copy each time.' },
    { do: 'choose', find: field('Frequency'), value: 'monthly', caption: 'Choose how often it repeats.' },
    { do: 'choose', find: field('When it runs'), value: 'draft', caption: 'Create a draft to check, or let it post by itself.' },
    { do: 'type', find: field('Start date'), value: isoDay(3), caption: 'Choose the first date.' },
    { do: 'click', find: button('Create transaction'), caption: 'Click Create transaction.' },
    { do: 'point', find: row('Monthly rent'), caption: 'It now runs by itself on the date shown.' }
  ]
};

export const autoMatchTutorial = {
  id: 'auto-match',
  title: 'Reconcile and match automatically',
  summary: 'Let the app suggest which bank lines and payments belong together.',
  page: ROUTES.automationAutoReconciliation,
  permissions: [
    PERMISSIONS.automationReconciliationRead, PERMISSIONS.automationReconciliationManage, PERMISSIONS.automationReconciliationRun,
    PERMISSIONS.automationDocumentMatchingRead, PERMISSIONS.automationDocumentMatchingRun
  ],
  createPractice() {
    const path = `${BASE}/auto-reconciliation`;
    const profileId = id('reconciliation-profile');
    let profile = null;
    let runs = [];
    let matches = [];
    return practice([
      get('/modules/banking/accounts', () => wrap(bankAccounts)),
      get(`${path}/profiles`, () => wrap(profile ? [profile] : [])),
      post(`${path}/profiles`, (body) => {
        const account = bankAccounts[0];
        profile = { id: profileId, name: body.name, bank_account_id: account.id, bank_account_code: account.code, bank_account_name: account.name, min_confidence_score: body.minConfidenceScore, is_enabled: true, created_at: now() };
        return wrap(profile);
      }),
      get(`${path}/runs`, () => wrap(runs)),
      post(`${path}/runs`, () => {
        runs = [{ id: id('reconciliation-run'), profile_id: profileId, profile_name: profile.name, status: 'completed', run_date: isoDay(), summary_json: { candidateLines: 12, suggestionsStored: 9 }, created_at: now() }];
        return wrap({ processed: 1, failed: 0, runs });
      }),
      get(`${BASE}/document-matching/results`, () => wrap(matches)),
      post(`${BASE}/document-matching/runs`, () => {
        matches = [
          { id: id('match-1'), source_entity_type: 'invoice', target_entity_type: 'customer_receipt', source_code: 'INV-0007', target_code: 'RCT-0004', confidence_score: '0.97' },
          { id: id('match-2'), source_entity_type: 'bill', target_entity_type: 'vendor_payment', source_code: 'BILL-0003', target_code: 'PAY-0002', confidence_score: '0.91' }
        ];
        return wrap({ processed: 2, createdProfiles: [] });
      })
    ]);
  },
  tryIt: { label: 'Set up real matching', to: ROUTES.automationAutoReconciliation },
  doneMessage: 'You have seen how to get matching suggestions. Nothing changes in your books until you accept a match yourself.',
  steps: [
    ...openPage(ROUTES.automationAutoReconciliation, 'Choose Auto Reconciliation.'),
    { do: 'click', find: button('New profile'), caption: 'A profile tells the app which bank account to check. Click New profile.' },
    { do: 'type', find: field('Name'), value: 'Main account', caption: 'Name it.' },
    { do: 'choose', find: field('Bank account'), value: bankAccounts[0].id, caption: 'Choose the bank account.' },
    { do: 'type', find: field('Minimum score'), value: '0.9', caption: 'Choose how sure a match must be. 0.9 means 90 percent.' },
    { do: 'click', find: button('Create profile'), caption: 'Click Create profile.' },
    { do: 'click', find: inRow('Main account', button('Run')), caption: 'Run it.' },
    { do: 'point', find: textOf('Completed'), caption: 'The run shows how many bank lines it checked and how many matches it suggests.' },
    { do: 'click', find: sideLink(ROUTES.automation), caption: 'Go back to Automation.' },
    { do: 'click', find: pageLink(ROUTES.automationDocumentMatching), caption: 'Choose Document Matching.' },
    { do: 'click', find: button('Run matching'), caption: 'This one pairs invoices and bills with their payments. Click Run matching.' },
    { do: 'point', find: row('INV-0007'), caption: 'Each line shows two records that seem to belong together, and how sure the app is.' }
  ]
};

export const classifyTutorial = {
  id: 'classify-transactions',
  title: 'Classify transactions with rules',
  summary: 'Teach the app what a word such as fuel means and test it.',
  page: ROUTES.automationAiClassification,
  permissions: [PERMISSIONS.automationClassificationRead, PERMISSIONS.automationClassificationManage, PERMISSIONS.automationClassificationRun],
  createPractice() {
    const path = `${BASE}/ai-classification`;
    let rule = null;
    return practice([
      get(`${path}/rules`, () => wrap(rule ? [rule] : [])),
      post(`${path}/rules`, (body) => {
        rule = { id: id('classification-rule'), name: body.name, target_kind: body.targetKind, keyword_pattern: body.keywordPattern, exclude_pattern: null, output_json: body.output, priority: body.priority, is_enabled: true, created_at: now() };
        return wrap(rule);
      }),
      post(`${path}/classify`, () => wrap({ matchedRule: rule, classification: rule.output_json, confidenceScore: 0.95 }))
    ]);
  },
  tryIt: { label: 'Add a real rule', to: ROUTES.automationAiClassification },
  doneMessage: 'You have seen how to classify by keyword. Add one rule for each kind of spending you see often.',
  steps: [
    ...openPage(ROUTES.automationAiClassification, 'Choose Rules Classification.'),
    { do: 'click', find: button('New rule'), caption: 'Click New rule.' },
    { do: 'type', find: field('Name'), value: 'Fuel', caption: 'Name the rule.' },
    { do: 'type', find: field('Classification (output)'), value: 'Fuel expense', caption: 'Enter what a match should be called.' },
    { do: 'type', find: field('Keywords (each word found raises the score)'), value: 'fuel petrol diesel', caption: 'Enter the words to look for.' },
    { do: 'click', find: button('Create rule'), caption: 'Click Create rule.' },
    { do: 'type', find: field('Sample text'), value: 'Diesel for delivery van', caption: 'Test it with a real description.' },
    { do: 'click', find: button('Classify'), caption: 'Click Classify.' },
    { do: 'point', find: textOf('Fuel expense · rule "Fuel" · score 0.95'), caption: 'The app recognised it as fuel.' }
  ]
};

export const smartNotificationsTutorial = {
  id: 'smart-notifications',
  title: 'Set up smart notifications',
  summary: 'Get a warning when a bank balance falls too low.',
  page: ROUTES.automationSmartNotifications,
  permissions: [PERMISSIONS.automationNotificationsRead, PERMISSIONS.automationNotificationsManage, PERMISSIONS.automationNotificationsRun],
  createPractice() {
    const path = `${BASE}/smart-notifications`;
    let rule = null;
    let events = [];
    return practice([
      get(`${path}/rules`, () => wrap(rule ? [rule] : [])),
      post(`${path}/rules`, (body) => {
        rule = { id: id('notification-rule'), code: body.code, name: body.name, trigger_type: body.triggerType, severity: body.severity, config_json: body.config, is_enabled: true, created_at: now() };
        return wrap(rule);
      }),
      post(`${path}/run`, () => {
        events = [{
          id: id('notification-event'), title: 'Low bank balance', message: `${bankAccounts[0].name} is below 5,000.00`, body: `${bankAccounts[0].name} is below 5,000.00`, severity: 'warning',
          recipient_count: 2, read_count: 0, created_at: now()
        }];
        return wrap({ rulesEvaluated: 1, createdCount: 1 });
      }),
      get(`${path}/events`, () => wrap(events))
    ]);
  },
  tryIt: { label: 'Set up a real warning', to: ROUTES.automationSmartNotifications },
  doneMessage: 'You have seen how to set up a warning. It also appears under the bell at the top of the page.',
  steps: [
    ...openPage(ROUTES.automationSmartNotifications, 'Choose Smart Notifications.'),
    { do: 'click', find: button('New rule'), caption: 'Click New rule.' },
    { do: 'type', find: field('Code'), value: 'LOW_BALANCE', caption: 'Enter a short code.' },
    { do: 'type', find: field('Name'), value: 'Bank balance is low', caption: 'Name the warning.' },
    { do: 'choose', find: field('Trigger'), value: 'low_bank_balance', caption: 'Choose what sets it off.' },
    { do: 'choose', find: field('Severity'), value: 'warning', caption: 'Choose how serious it is.' },
    { do: 'type', find: field('Alert when balance is below'), value: '5000', caption: 'Enter the lowest balance you are happy with.' },
    { do: 'click', find: button('Create rule'), caption: 'Click Create rule.' },
    { do: 'click', find: button('Run now'), caption: 'It checks by itself, but you can also click Run now.' },
    { do: 'point', find: textOf('Low bank balance'), caption: 'The warning was sent to the people who should see it.' }
  ]
};
