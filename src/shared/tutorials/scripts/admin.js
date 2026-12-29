import { PERMISSIONS } from '../../../app/constants/permissions.js';
import { ROUTES } from '../../../app/constants/routes.js';
import { endpoints } from '../../api/endpoints.js';
import { byId, customers, get, id, now, patch, post, practice, put } from '../sampleData.js';
import { button, buttonWith, field, heading, inRow, row, sideLink, topBar } from '../tutorialEngine.js';

const { users: userPaths, roles: rolePaths, organizations, settings, permissions } = endpoints.core;
const { approvalLevels, types } = endpoints.documents;
const colleague = { id: id('user'), email: 'kofi@example.com', first_name: 'Kofi', last_name: 'Owusu', status: 'active', roles: [], created_at: now() };
const roles = [{ id: id('role-admin'), name: 'Admin', created_at: now() }, { id: id('role-cashier'), name: 'Cashier', created_at: now() }];

export const approveRequestTutorial = {
  id: 'approve-request',
  title: 'Approve or reject a request',
  summary: 'See what is waiting for you, approve one request and reject another.',
  permissions: [PERMISSIONS.approvalsInboxRead, PERMISSIONS.approvalsAct],
  createPractice() {
    const request = (key, type, title) => ({
      approval_id: id(`approval-${key}`), document_id: id(`document-${key}`), entity_id: id(`entity-${key}`), entity_type: type, source: 'documents',
      title, document_type_name: type === 'bill' ? 'Bill' : 'Invoice', approval_status: 'pending', requested_by_name: 'Kofi Owusu', submitted_at: now()
    });
    let list = [request('one', 'invoice', `Invoice INV-0005 for ${customers[0].name}`), request('two', 'bill', 'Bill BILL-0009 from City Supplies')];
    const drop = (entry) => () => { list = list.filter((other) => other !== entry); return { ok: true }; };
    const { invoices, bills } = endpoints.modules.transactions;
    return practice([
      get(endpoints.workflow.approvalsInbox({}), () => ({ data: list, paging: { limit: 50, offset: 0, total: list.length } })),
      post(invoices.approve(list[0].entity_id), drop(list[0])),
      post(bills.reject(list[1].entity_id), drop(list[1]))
    ]);
  },
  tryIt: { label: 'Open my approvals', to: ROUTES.approvalsInbox },
  doneMessage: 'You have seen how to deal with requests. Nothing moves forward until someone approves it, so check this page every day.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.approvalsInbox), caption: 'Open Approvals Inbox from the side menu. Everything waiting for you is here.' },
    { do: 'point', find: inRow('INV-0005', button('Open')), caption: 'Use Open to read the full document before you decide.' },
    { do: 'click', find: inRow('INV-0005', button('Approve')), caption: 'This invoice is correct, so click Approve.' },
    { do: 'click', find: button('Approve Request'), caption: 'Confirm by clicking Approve Request.' },
    { do: 'click', find: inRow('BILL-0009', button('Reject')), caption: 'This bill has a problem, so click Reject.' },
    { do: 'type', find: field('Reason for Rejection (Optional)'), value: 'The amount does not match the delivery note.', caption: 'Say why, so the person can fix it.' },
    { do: 'click', find: button('Reject Request'), caption: 'Click Reject Request. It goes back to the person who sent it.' },
    { do: 'point', find: heading('Approvals Inbox'), caption: 'Nothing else is waiting for you.' }
  ]
};

export const setUpApprovalsTutorial = {
  id: 'set-up-approvals',
  title: 'Set up who approves what',
  summary: 'Create an approval step, choose who acts on it and put it to use.',
  page: ROUTES.adminSettings,
  permissions: [PERMISSIONS.settingsRead, PERMISSIONS.settingsManage],
  createPractice() {
    const levelId = id('level');
    let levels = [];
    let ladder = [];
    let approvers = [];
    return practice([
      get(userPaths.list, () => [colleague]),
      get(approvalLevels.list, () => [...levels]),
      post(approvalLevels.create, (body) => { levels = [{ ...body, id: levelId }]; return levels[0]; }),
      get(approvalLevels.getUsers(levelId), () => approvers),
      put(approvalLevels.setUsers(levelId), (body) => { approvers = body.user_ids.length ? [colleague] : []; return approvers; }),
      get(approvalLevels.global, () => ladder),
      put(approvalLevels.global, (body) => { ladder = body.approval_level_ids.map((key) => byId(levels, key)); return ladder; }),
      get(types.list, () => [{ id: id('type'), code: 'INVOICE', name: 'Invoice', approval_levels: [] }])
    ]);
  },
  tryIt: { label: 'Open my settings', to: ROUTES.adminSettings },
  doneMessage: 'You have seen how to set up approvals. You can give one kind of document its own steps with Configure Override.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.adminSettings), caption: 'Open Settings from the side menu.' },
    { do: 'click', find: button('Approvals & Document Types'), caption: 'Choose Approvals & Document Types.' },
    { do: 'click', find: button('Add Level'), caption: 'A level is one step of approval. Click Add Level.' },
    { do: 'type', find: field('Code'), value: 'FINANCE_MANAGER', caption: 'Give it a code in capital letters, with no spaces.' },
    { do: 'type', find: field('Display Name'), value: 'Finance Manager', caption: 'Give it the name people will see.' },
    { do: 'click', find: button('Create Level'), caption: 'Click Create Level.' },
    { do: 'click', find: button('Approvers'), caption: 'Next, open Approvers to choose who can act at this step.' },
    { do: 'click', find: inRow('Finance Manager', button('Assign')), caption: 'Click Assign.' },
    { do: 'click', find: buttonWith('Kofi Owusu'), caption: 'Choose the person. You can choose more than one, and any of them can approve.' },
    { do: 'click', find: button('Save Approvers'), caption: 'Click Save Approvers.' },
    { do: 'click', find: button('Approval Ladders'), caption: 'Now open Approval Ladders to put the step to use.' },
    { do: 'click', find: button('Configure Global'), caption: 'The global ladder applies to every kind of document. Click Configure Global.' },
    { do: 'click', find: buttonWith('Finance Manager'), caption: 'Click the level to add it. If you have several, their order here is the order of approval.' },
    { do: 'click', find: button('Save Global Ladder'), caption: 'Save it.' },
    { do: 'point', find: row('Inherited from global ladder'), caption: 'Invoices now need approval from the Finance Manager.' }
  ]
};

export const addUserTutorial = {
  id: 'add-user',
  title: 'Add a user and give them a role',
  summary: 'Create a sign-in for a colleague and decide what they can do.',
  permissions: [PERMISSIONS.usersRead, PERMISSIONS.usersManage, PERMISSIONS.rbacRolesRead],
  createPractice() {
    let user = null;
    return practice([
      get(userPaths.list, () => (user ? [user] : [])),
      post(userPaths.create, (body) => { user = { ...colleague, first_name: '', last_name: '', email: body.email }; return user; }),
      get(userPaths.detail(colleague.id), () => user),
      patch(userPaths.update(colleague.id), (body) => { user = { ...user, ...body, password: undefined }; return user; }),
      post(userPaths.assignRoles(colleague.id), (body) => { user = { ...user, roles: body.roleIds.map((key) => byId(roles, key)) }; return user; }),
      get(rolePaths.list, () => roles),
      get(userPaths.signature(colleague.id), () => null)
    ]);
  },
  tryIt: { label: 'Add a real user', to: ROUTES.adminUsers },
  doneMessage: 'You have seen how to add a user. Give them their email and password, and ask them to change the password.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.adminUsers), caption: 'Open Users from the side menu.' },
    { do: 'click', find: button('New User'), caption: 'Click New User.' },
    { do: 'type', find: field('Email Address'), value: colleague.email, caption: 'Enter their work email. They sign in with it.' },
    { do: 'type', find: field('Password'), value: 'Sample-Pass-2468', caption: 'Set a first password for them.' },
    { do: 'click', find: button('Create User'), caption: 'Click Create User.' },
    { do: 'click', find: button(`View ${colleague.email}`), caption: 'A new user can do nothing until they have a role. Open them from the list.' },
    { do: 'type', find: field('First Name'), value: 'Kofi', caption: 'Add their first name.' },
    { do: 'type', find: field('Last Name'), value: 'Owusu', caption: 'Add their last name.' },
    { do: 'click', find: button('Save Changes'), caption: 'Click Save Changes.' },
    { do: 'choose', find: field('Role to assign'), value: id('role-cashier'), caption: 'Choose the role that fits their job. The role decides which pages they see.' },
    { do: 'click', find: button('Assign Role'), caption: 'Click Assign Role.' },
    { do: 'point', find: row('Cashier'), caption: 'They now have the role.' },
    { do: 'point', find: button('Disable User'), caption: 'If they leave, click Disable User. They can no longer sign in, and their work stays.' }
  ]
};

const allowed = [
  ['transactions.invoice.read', 'See invoices'], ['transactions.invoice.create', 'Create invoices'], ['transactions.bill.read', 'See bills'],
  ['accounting.journals.read', 'See journals'], ['hr.payroll.read', 'See payroll']
].map(([code, description]) => ({ id: id(code), code, description }));

export const createRoleTutorial = {
  id: 'create-role',
  title: 'Create a role and set its permissions',
  summary: 'Make a role for a job and choose exactly what it allows.',
  permissions: [PERMISSIONS.rbacRolesRead, PERMISSIONS.rbacRolesManage],
  createPractice() {
    const roleId = id('role-new');
    let list = roles;
    let attached = [];
    return practice([
      get(rolePaths.list, () => list),
      post(rolePaths.create, (body) => { list = [...roles, { id: roleId, name: body.name, created_at: now() }]; return list.at(-1); }),
      get(permissions.list, () => allowed),
      get(rolePaths.permissions(roleId), () => ({ permissions: attached })),
      post(rolePaths.attachPermissions(roleId), (body) => { attached = allowed.filter((entry) => body.permissionCodes.includes(entry.code)); return { permissions: attached }; })
    ]);
  },
  tryIt: { label: 'Create a real role', to: ROUTES.adminRoles },
  doneMessage: 'You have seen how to create a role. Give people only the permissions their job needs.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.adminRoles), caption: 'Open Roles from the side menu.' },
    { do: 'click', find: button('New Role'), caption: 'Click New Role.' },
    { do: 'type', find: field('Role Name'), value: 'Sales Assistant', caption: 'Name the role after the job.' },
    { do: 'click', find: button('Create Role'), caption: 'Click Create Role.' },
    { do: 'click', find: button('Manage Sales Assistant'), caption: 'Open the role to choose what it allows.' },
    { do: 'type', find: field('Search by code, description, or domain...'), value: 'invoice', caption: 'There are many permissions, so search for the ones you need.' },
    { do: 'click', find: button('Expand All'), caption: 'Click Expand All to see them.' },
    { do: 'click', find: field('Select transactions.invoice.read'), caption: 'Tick what the job needs. This one lets them see invoices.' },
    { do: 'click', find: field('Select transactions.invoice.create'), caption: 'This one lets them create invoices.' },
    { do: 'click', find: buttonWith('Attach ('), caption: 'Click Attach to add the ticked permissions to the role.' },
    { do: 'point', find: row('Create invoices'), caption: 'The role has them now. Use Detach in the same way to take one away.' }
  ]
};

export const companySettingsTutorial = {
  id: 'company-settings',
  title: 'Change company settings',
  summary: 'Update the details printed on your invoices, and find the other settings.',
  permissions: [PERMISSIONS.settingsRead, PERMISSIONS.settingsManage],
  createPractice() {
    let company = {
      id: id('company'), name: 'Sample Company Ltd', contact_email: 'accounts@example.com', contact_phone: '+233 20 000 0000',
      address_json: { addressLine1: '12 Ring Road', city: 'Accra', country: 'Ghana' }, branding_json: {}
    };
    return practice([
      get(organizations.me, () => company),
      patch(organizations.updateMe, (body) => { company = { ...company, ...body }; return company; })
    ]);
  },
  tryIt: { label: 'Open my company details', to: ROUTES.adminOrg },
  doneMessage: 'You have seen where company details and settings are kept. New documents use the updated details.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.adminOrg), caption: 'Open Organization from the side menu.' },
    { do: 'type', find: field('Contact phone'), value: '+233 30 000 0000', caption: 'These details are printed on your documents. Change any that are out of date.' },
    { do: 'type', find: field('Address line 1'), value: '5 Liberation Road', caption: 'Update the address if you have moved.' },
    { do: 'type', find: field('Tax ID'), value: 'C0000000000', caption: 'Enter your tax identification number.' },
    { do: 'click', find: button('Save changes'), caption: 'Click Save changes.' },
    { do: 'point', find: field('Upload new logo'), caption: 'Upload your logo here to show it on printed documents.' },
    { do: 'click', find: sideLink(ROUTES.adminSettings), caption: 'Now open Settings for the rest.' },
    { do: 'click', find: button('Appearance'), caption: 'Appearance changes the font and text size on this device.' },
    { do: 'click', find: button('Email Settings'), caption: 'Email Settings is where you set up sending email from the app.' },
    { do: 'click', find: button('General Preferences'), caption: 'General Preferences has the settings for the whole company.' }
  ]
};

export const companySetupTutorial = {
  id: 'company-setup',
  title: 'Set up your company',
  summary: 'Fill in the setup form that appears the first time you sign in.',
  permissions: [],
  createPractice() {
    let required = true;
    return practice([
      get(settings.onboarding.get, () => ({
        required, user: { fullName: '', email: '' }, organization: { name: 'Sample Company Ltd', baseCurrencyCode: 'GHS' }, accounting: {}, journalWorkflow: {}
      })),
      put(settings.onboarding.complete, () => { required = false; return { required }; })
    ]);
  },
  tryIt: { label: 'Go to the dashboard', to: ROUTES.dashboard },
  doneMessage: 'You have seen the first-time setup. You can change these choices later under Organization and Settings.',
  steps: [
    { do: 'type', find: field('Full name'), value: 'Ama Mensah', caption: 'This form appears once, before you start. First, enter your own name.' },
    { do: 'type', find: field('Contact email'), value: 'accounts@example.com', caption: 'Enter the company email. It is printed on your documents.' },
    { do: 'type', find: field('Contact phone'), value: '+233 20 000 0000', caption: 'Enter the company phone number.' },
    { do: 'type', find: field('Business address'), value: '12 Ring Road', caption: 'Enter the address.' },
    { do: 'type', find: field('City'), value: 'Accra', caption: 'Enter the city.' },
    { do: 'type', find: field('Country'), value: 'Ghana', caption: 'Enter the country.' },
    { do: 'choose', find: field('Inventory costing method'), value: 'WEIGHTED_AVERAGE', caption: 'Choose how stock is valued. Weighted average suits most businesses. Ask your accountant if you are not sure.' },
    { do: 'point', find: buttonWith('Require approval for workflow documents'), caption: 'Leave this on if someone should check documents before they are final.' },
    { do: 'point', find: buttonWith('Require a reason when rejecting'), caption: 'This makes approvers say why they rejected something.' },
    { do: 'click', find: button('Complete setup'), caption: 'Click Complete setup.' },
    { do: 'point', find: sideLink(ROUTES.dashboard), caption: 'You are in. Your company is ready to use.' }
  ]
};

export const findYourWayTutorial = {
  id: 'find-your-way',
  title: 'Find your way around',
  summary: 'A short tour of the menu, search and the pages you will use most.',
  page: ROUTES.dashboard,
  permissions: [],
  createPractice: () => practice([]),
  tryIt: { label: 'Go to the dashboard', to: ROUTES.dashboard },
  doneMessage: 'That is the tour. Open Tutorials whenever you want to see how something is done.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.dashboard), caption: 'The Dashboard is your first page. It sums up how the business is doing.' },
    { do: 'point', find: sideLink(ROUTES.accountingCoa), needs: PERMISSIONS.accountingCoaRead, caption: 'The side menu lists every page you can use, grouped by the kind of work. Scroll down to see the rest.' },
    { do: 'click', find: sideLink(ROUTES.tutorials), caption: 'Tutorials has a short demonstration of each everyday task, like this one.' },
    { do: 'point', find: topBar('Search partners, accounts, journals, documents…'), caption: 'Use search to jump straight to a customer, account or document.' },
    { do: 'point', find: topBar('Toggle sidebar'), caption: 'This button hides the side menu when you need more room.' },
    { do: 'point', find: topBar('My profile'), caption: 'Your name, password and signature are under My profile.' },
    { do: 'click', find: sideLink(ROUTES.dashboard), caption: 'Click Dashboard at any time to come back to the start.' }
  ]
};
