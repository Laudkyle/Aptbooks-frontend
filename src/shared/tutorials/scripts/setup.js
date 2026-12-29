import { PERMISSIONS } from '../../../app/constants/permissions.js';
import { ROUTES } from '../../../app/constants/routes.js';
import { endpoints } from '../../api/endpoints.js';
import { customers, get, id, now, post, practice } from '../sampleData.js';
import { button, field, heading, inRow, row, sideLink, textOf, topBar, within } from '../tutorialEngine.js';

const wrap = (data) => ({ data });
const { users: userPaths, dimensionSecurity, apiKeys } = endpoints.core;
const { printing, integrationAdmin } = endpoints.modules;
const pdf = 'signed-agreement.pdf';

export const secureAccountTutorial = {
  id: 'secure-account',
  title: 'Secure your account',
  summary: 'Turn on two-step verification, so a password alone is not enough to sign in.',
  page: ROUTES.me,
  permissions: [],
  createPractice() {
    let on = false;
    return practice([
      get(userPaths.me, () => ({ user: { id: id('me'), email: 'ama@example.com', full_name: 'Ama Mensah', two_factor_enabled: on }, roles: [], permissions: [] })),
      get(userPaths.meLoginHistory(50), () => wrap([{ id: id('login'), created_at: now(), success: true, ip: '192.0.2.10', user_agent: 'Chrome on Windows' }])),
      post(endpoints.auth.twofa.enroll, () => ({ twoFactorRequired: true, challengeId: id('challenge'), method: 'email', maskedEmail: 'a•••@example.com', expiresInSeconds: 600 })),
      post(endpoints.auth.twofa.verify, () => { on = true; return { ok: true, method: 'email' }; })
    ]);
  },
  tryIt: { label: 'Secure my account', to: ROUTES.me },
  doneMessage: 'You have seen how to turn on two-step verification. From then on, each sign-in also asks for a code sent to your email.',
  steps: [
    { do: 'click', find: topBar('My profile'), caption: 'Click your name at the top of the page.' },
    { do: 'click', find: button('Send verification code'), caption: 'Under Two-step verification, click Send verification code.' },
    { do: 'type', find: field('Code sent to a•••@example.com'), value: '482913', caption: 'Open your email and type the six numbers you received.' },
    { do: 'click', find: button('Verify & enable'), caption: 'Click Verify & enable.' },
    { do: 'point', find: textOf('Enabled'), caption: 'Your account is now protected.' },
    { do: 'point', find: heading('My profile'), caption: 'This page also lists recent sign-ins. If you see one that was not you, change your password.' }
  ]
};

const templateId = id('template');
export const printedDocumentsTutorial = {
  id: 'printed-documents',
  title: 'Design printed documents',
  summary: 'Choose how your invoices look on paper and use that design.',
  page: ROUTES.printingTemplates,
  permissions: [PERMISSIONS.printingTemplatesRead, PERMISSIONS.printingTemplatesManage],
  createPractice() {
    const classic = { id: id('template-classic'), code: 'CLASSIC', name: 'Classic', base_template_key: 'classic', paper_size: 'A4', version_no: 1, is_active: true, is_published: true };
    let created = null;
    let invoiceTemplate = classic.id;
    const { documentTemplates, assignments } = printing;
    const page = () => ({ html: `<div style="font:14px sans-serif;padding:32px"><h1>INVOICE</h1><p>INV-0001</p><p>${customers[0].name}</p><p>Office Chair × 2</p><h3>Total GHS 1,200.00</h3></div>` });
    return practice([
      get(documentTemplates.list(), () => [classic, created].filter(Boolean)),
      post(documentTemplates.create, (body) => {
        created = { id: templateId, code: body.code ?? 'SHOP-INVOICE', name: body.name, base_template_key: body.baseTemplateKey, paper_size: body.paperSize, version_no: 1, is_active: true, is_published: false };
        return created;
      }),
      post(documentTemplates.publish(templateId), () => { created = { ...created, is_published: true }; return created; }),
      get('/modules/printing/render/sample/invoice', page),
      get(assignments.list(), () => [{ id: id('assignment'), entity_type: 'invoice', template_id: invoiceTemplate, is_active: true }]),
      post(assignments.upsert, (body) => { invoiceTemplate = body.templateId; return { id: id('assignment'), entity_type: body.entityType, template_id: body.templateId, is_active: true }; })
    ]);
  },
  tryIt: { label: 'Design a real document', to: ROUTES.printingTemplates },
  doneMessage: 'You have seen how to design a printed document. New prints and PDFs use it straight away.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.printingTemplates), caption: 'Open Document Templates from the side menu.' },
    { do: 'click', find: button('New template'), caption: 'Click New template.' },
    { do: 'type', find: field('Template name'), value: 'Shop invoice', caption: 'Name the design.' },
    { do: 'choose', find: field('Base design'), value: 'modern', caption: 'Choose the look you like.' },
    { do: 'choose', find: field('Paper size'), value: 'A4', caption: 'Choose your paper size.' },
    { do: 'click', find: button('Save template'), caption: 'Click Save template.' },
    { do: 'click', find: inRow('Shop invoice', button('Sample')), caption: 'Look at a sample before you use it.' },
    { do: 'point', find: textOf('Sample preview'), caption: 'This is how a printed invoice will look.' },
    { do: 'click', find: button('Close'), caption: 'Close the sample.' },
    { do: 'click', find: button('Template Registry'), caption: 'Go back to the list.' },
    { do: 'click', find: inRow('Shop invoice', button('Publish')), caption: 'Click Publish to make the design ready.' },
    { do: 'click', find: sideLink(ROUTES.printingAssignments), caption: 'Now open Print Assignments.' },
    { do: 'choose', find: within('Invoice', field('Template')), value: templateId, caption: 'Next to Invoice, choose your new design.' },
    { do: 'click', find: within('Invoice', button('Update')), caption: 'Click Update to save it.' }
  ]
};

export const dimensionSecurityTutorial = {
  id: 'limit-departments',
  title: 'Limit who sees which departments or projects',
  summary: 'Let a person or a role see only the departments they work with.',
  page: ROUTES.adminDimensionSecurity,
  permissions: [PERMISSIONS.dimensionSecurityRead, PERMISSIONS.dimensionSecurityManage],
  createPractice() {
    const user = { id: id('user'), email: 'kofi@example.com', full_name: 'Kofi Owusu' };
    const role = { id: id('role-cashier'), name: 'Cashier' };
    let rules = [];
    return practice([
      get(dimensionSecurity.options, () => wrap({
        users: [user], roles: [role], departments: [{ id: id('department'), code: 'SALES', name: 'Sales' }, { id: id('department-2'), code: 'ADMIN', name: 'Administration' }],
        locations: [], costCenters: [], profitCenters: [], investmentCenters: [], projects: []
      })),
      get('/core/dimension-security/rules', () => wrap(rules)),
      post(dimensionSecurity.createRule, (body) => {
        rules = [{ id: id('dimension-rule'), principal_type: body.principalType, principal_id: body.principalId, principal_name: user.full_name, principal_email: user.email, effect: body.effect, rule_json: body.ruleJson, note: body.note, created_at: now() }];
        return wrap(rules[0]);
      })
    ]);
  },
  tryIt: { label: 'Add a real rule', to: ROUTES.adminDimensionSecurity },
  doneMessage: 'You have seen how to limit what someone can see. Choose User Role instead to set it for everyone with that role.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.adminDimensionSecurity), caption: 'Open Dimension Security from the side menu.' },
    { do: 'click', find: button('New Security Rule'), caption: 'Click New Security Rule.' },
    { do: 'choose', find: field('Principal'), value: id('user'), caption: 'Choose the person.' },
    { do: 'point', find: textOf('Allow Access'), caption: 'Allow Access means they see only what you pick below. Deny Access hides it.' },
    { do: 'choose', find: field('Departments'), value: id('department'), caption: 'Choose the department.' },
    { do: 'type', find: field('Add notes about this security rule...'), value: 'Sales team only', caption: 'Add a note, so others know why.' },
    { do: 'click', find: button('Create Rule'), caption: 'Click Create Rule.' },
    { do: 'point', find: row('Kofi Owusu'), caption: 'The rule is in place.' }
  ]
};

export const connectSystemsTutorial = {
  id: 'connect-systems',
  title: 'Connect other systems',
  summary: 'Save a connection, send events to another system and create a key for it to sign in with.',
  page: ROUTES.adminConnections,
  permissions: [PERMISSIONS.integrationConnectionsRead, PERMISSIONS.integrationConnectionsManage, PERMISSIONS.webhooksManage, PERMISSIONS.settingsManage],
  createPractice() {
    const connectionId = id('connection');
    let connection = null;
    let webhook = null;
    let key = null;
    const { connections, webhooks } = integrationAdmin;
    return practice([
      get(connections.list, () => wrap(connection ? [connection] : [])),
      post(connections.list, (body) => { connection = { id: connectionId, type: body.type, name: body.name, status: body.status, config_json: body.configJson, last_tested_at: null, last_test_result: null, created_at: now() }; return wrap(connection); }),
      post(connections.test(connectionId), () => { connection = { ...connection, last_tested_at: now(), last_test_result: 'success' }; return wrap({ ok: true }); }),
      get(webhooks.list, () => wrap(webhook ? [webhook] : [])),
      post(webhooks.list, (body) => { webhook = { id: id('webhook'), event_type: body.eventType, target_url: body.targetUrl, status: 'active', created_at: now() }; return wrap({ ...webhook, secret: 'sample-secret-shown-once' }); }),
      get(apiKeys.list, () => wrap(key ? [key] : [])),
      post(apiKeys.create, (body) => { key = { id: id('api-key'), name: body.name, prefix: 'sample', is_active: true, created_at: now(), revoked_at: null }; return { ...key, apiKey: 'sample-key-shown-once' }; })
    ]);
  },
  tryIt: { label: 'Connect a real system', to: ROUTES.adminConnections },
  doneMessage: 'You have seen the three ways to connect another system. Give keys and secrets only to people you trust.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.adminConnections), caption: 'Open Connections from the side menu.' },
    { do: 'click', find: button('New connection'), caption: 'Click New connection.' },
    { do: 'type', find: field('Name'), value: 'Online shop', caption: 'Name the other system.' },
    { do: 'type', find: field('Address'), value: 'https://shop.example.com', caption: 'Enter its web address.' },
    { do: 'choose', find: field('Status'), value: 'enabled', caption: 'Turn it on.' },
    { do: 'click', find: button('Save'), caption: 'Click Save.' },
    { do: 'click', find: button('Check settings'), caption: 'Check that the settings are complete.' },
    { do: 'click', find: sideLink(ROUTES.adminWebhooks), caption: 'Next, open Webhooks to tell the other system when something happens.' },
    { do: 'click', find: button('New webhook'), caption: 'Click New webhook.' },
    { do: 'choose', find: field('Event'), value: 'accounting.journal.posted', caption: 'Choose the event.' },
    { do: 'type', find: field('Address to send to'), value: 'https://shop.example.com/events', caption: 'Enter where to send it.' },
    { do: 'click', find: button('Create webhook'), caption: 'Click Create webhook.' },
    { do: 'click', find: button('Done'), caption: 'Copy the secret first, because it is shown only once. Then click Done.' },
    { do: 'click', find: sideLink(ROUTES.adminApiKeys), caption: 'Last, open API Keys to let the other system sign in here.' },
    { do: 'click', find: button('Create API Key'), caption: 'Click Create API Key.' },
    { do: 'type', find: field('API Key Name'), value: 'Online shop', caption: 'Name it after the system that will use it.' },
    { do: 'click', find: button('Create API Key'), caption: 'Create it.' },
    { do: 'click', find: button('Done'), caption: 'Copy the key now, because you cannot see it again. Then click Done.' },
    { do: 'point', find: row('Online shop'), caption: 'If a key is ever lost or shared by mistake, revoke it from this list.' }
  ]
};

const DOCUMENTS = '/workflow/documents';
const documentId = id('document');
const contract = { id: id('type-contract'), code: 'CONTRACT', name: 'Contract', is_active: true, approval_levels: [] };
const invoice = { id: id('invoice-linked'), invoice_no: 'INV-0007', customer_name: customers[0].name, status: 'issued' };

export const uploadDocumentTutorial = {
  id: 'upload-document',
  title: 'Upload a document for approval',
  summary: 'Attach a file to one of your records and send it to be approved.',
  page: ROUTES.documents,
  permissions: [PERMISSIONS.documentsRead, PERMISSIONS.documentsCreate],
  createPractice() {
    let document = null;
    let versions = [];
    let approvals = [];
    return practice([
      get(`${DOCUMENTS}/types`, () => [contract]),
      get(`${DOCUMENTS}/entity-types`, () => ({ supported: ['invoice', 'bill', 'project', 'employee'] })),
      get('/modules/transactions/invoices', () => [invoice]),
      get(DOCUMENTS, () => (document ? [document] : [])),
      post(DOCUMENTS, (body) => {
        document = { ...body, id: documentId, workflow_state_code: 'DRAFT', created_at: now(), updated_at: now() };
        return document;
      }),
      get(`${DOCUMENTS}/${documentId}`, () => ({ document, versions, approvals })),
      post(`${DOCUMENTS}/${documentId}/versions`, () => {
        versions = [{ id: id('document-version'), document_id: documentId, version_no: 1, original_filename: pdf, size_bytes: 184320, created_at: now() }];
        return versions[0];
      }),
      post(`${DOCUMENTS}/${documentId}/submit`, () => {
        document = { ...document, workflow_state_code: 'SUBMITTED', submitted_at: now() };
        approvals = [{ id: id('document-approval'), approval_level_name: 'Finance Manager', status: 'PENDING', sequence: 1, created_at: now() }];
        return { document, approvals };
      })
    ]);
  },
  tryIt: { label: 'Upload a real document', to: ROUTES.documentCreate },
  doneMessage: 'You have seen how to send a document for approval. If it is rejected, upload a corrected version on the same page and submit it again.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.documents), caption: 'Open Documents from the side menu.' },
    { do: 'click', find: button('New document'), caption: 'Click New document.' },
    { do: 'type', find: field('Document Title'), value: 'Supply agreement', caption: 'Give the document a title.' },
    { do: 'choose', find: field('Document Type'), value: contract.id, caption: 'Choose what kind of document it is.' },
    { do: 'choose', find: field('Belongs to'), value: 'invoice', caption: 'Say what it is about, for example an invoice.' },
    { do: 'choose', find: field('Record'), value: invoice.id, caption: 'Choose the invoice.' },
    { do: 'click', find: button('Create Document'), caption: 'Click Create Document.' },
    { do: 'upload', find: textOf('Upload Version'), value: pdf, caption: 'Click Upload Version and choose the file from your computer.' },
    { do: 'point', find: row(pdf), caption: 'The file is attached.' },
    { do: 'click', find: button('Submit'), caption: 'Click Submit to send it for approval.' },
    { do: 'click', find: button('Confirm'), caption: 'Add a comment if you like, then confirm.' },
    { do: 'point', find: row('Finance Manager'), caption: 'It now waits for the person who approves it.' }
  ]
};
