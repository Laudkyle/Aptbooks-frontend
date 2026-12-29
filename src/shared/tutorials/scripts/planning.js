import { PERMISSIONS } from '../../../app/constants/permissions.js';
import { ROUTES } from '../../../app/constants/routes.js';
import { accounts, currency, currentPeriodId, get, id, isoDay, lastPeriodId, now, post, practice, vendors } from '../sampleData.js';
import { button, buttonWith, field, inRow, pageLink, row, sideLink, tab, textOf } from '../tutorialEngine.js';

const BASE = '/reporting';
const YEAR = new Date().getFullYear();
const wrap = (data) => ({ data });
const center = (key, code, name, centerType = 'cost') => ({
  id: id(key), code, name, status: 'active', centerType, parentId: null, validFrom: null, validTo: null, isBlocked: false, created_at: now(), updated_at: now()
});
const shopFloor = center('center-1', 'SHOP', 'Shop Floor');
const office = center('center-2', 'OFFICE', 'Head Office');
const lines = (body, owner) => body.lines.map((line, index) => ({ id: id(`${owner}-line-${index}`), account_id: line.accountId, period_id: line.periodId, amount: line.amount, dimension_json: {} }));
const versionOf = (body, changes = {}) => ({
  version_no: body.versionNo, name: body.name, status: body.status ?? 'draft', workflow_status: 'draft', created_at: now(), lines: [], ...changes
});

/* ---------------------------------------------------------------- budgets */
const BUDGETS = `${BASE}/budgets`;
const budgetId = id('budget');
const budgetVersion = id('budget-version');

export const budgetTutorial = {
  id: 'prepare-budget',
  title: 'Prepare a budget',
  summary: 'Create the budget, add what you plan to spend, get it approved and lock it.',
  page: ROUTES.planningBudgets,
  permissions: [PERMISSIONS.reportingBudgetsRead, PERMISSIONS.reportingBudgetsManage],
  createPractice() {
    let budget = null;
    let version = null;
    const change = (changes) => { version = { ...version, ...changes }; return wrap(version); };
    const path = `${BUDGETS}/${budgetId}/versions`;
    return practice([
      get(BUDGETS, () => wrap(budget ? [budget] : [])),
      post(BUDGETS, (body) => {
        budget = { id: budgetId, name: body.name, fiscal_year: body.fiscalYear, currency_code: body.currencyCode, status: body.status, created_at: now(), updated_at: now() };
        return wrap(budget);
      }),
      get(`${BUDGETS}/${budgetId}`, () => wrap({ ...budget, versions: version ? [version] : [] })),
      post(path, (body) => { version = { id: budgetVersion, ...versionOf(body) }; return wrap(version); }),
      post(`${path}/${budgetVersion}/lines`, (body) => change({ lines: lines(body, 'budget') })),
      post(`${path}/${budgetVersion}/submit`, () => change({ workflow_status: 'in_review', submitted_at: now() })),
      post(`${path}/${budgetVersion}/approve`, () => change({ workflow_status: 'approved', approved_at: now() })),
      post(`${path}/${budgetVersion}/finalize`, () => change({ status: 'final' }))
    ]);
  },
  tryIt: { label: 'Prepare a real budget', to: ROUTES.planningBudgets },
  doneMessage: 'You have seen how to prepare a budget. Once it is final, reports can compare it with what you really spend.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.planningBudgets), caption: 'Open Budgets from the side menu.' },
    { do: 'click', find: button('New Budget'), caption: 'Click New Budget.' },
    { do: 'type', find: field('Budget Name'), value: 'Yearly Budget', caption: 'Give the budget a name.' },
    { do: 'type', find: field('Fiscal Year'), value: String(YEAR), caption: 'Enter the year it covers.' },
    { do: 'choose', find: field('Currency'), value: currency(), caption: 'Choose the currency.' },
    { do: 'click', find: button('Create Budget'), caption: 'Click Create Budget.' },
    { do: 'click', find: pageLink(ROUTES.planningBudgetDetail(budgetId)), caption: 'Open it.' },
    { do: 'click', find: button('New Version'), caption: 'A budget is written in versions, so you can try different plans.' },
    { do: 'type', find: field('Version Name (Optional)'), value: 'First plan', caption: 'Name this version.' },
    { do: 'click', find: button('Create Version'), caption: 'Click Create Version.' },
    { do: 'click', find: button('Add Lines'), caption: 'Now add the amounts you plan.' },
    { do: 'choose', find: field('Account'), value: accounts.rent.id, caption: 'Choose the account, for example Rent.' },
    { do: 'choose', find: field('Period'), value: currentPeriodId, caption: 'Choose the month.' },
    { do: 'type', find: field('Amount'), value: '3000', caption: 'Enter the amount you plan to spend.' },
    { do: 'click', find: button('Add Lines'), caption: 'Click Add Lines to save it.' },
    { do: 'point', find: textOf('1 line'), caption: 'The line is in your budget. Add the other accounts and months the same way.' },
    { do: 'click', find: button('Submit'), caption: 'When the plan is ready, submit it for approval.' },
    { do: 'click', find: button('Submit'), caption: 'Confirm it.' },
    { do: 'click', find: button('Approve'), needs: PERMISSIONS.reportingBudgetsApprove, caption: 'The person who approves budgets clicks Approve.' },
    { do: 'click', find: button('Approve'), needs: PERMISSIONS.reportingBudgetsApprove, caption: 'They confirm it too.' },
    { do: 'click', find: button('Finalize'), caption: 'Finalize locks the budget so nobody can change it.' },
    { do: 'click', find: button('Confirm'), caption: 'Confirm once more, because this cannot be undone.' }
  ]
};

/* -------------------------------------------------------------- forecasts */
const FORECASTS = `${BASE}/forecasts`;
const forecastId = id('forecast');
const firstForecast = id('forecast-version-1');
const secondForecast = id('forecast-version-2');
const expected = { id: id('scenario'), code: 'EXPECTED', name: 'Expected', status: 'active', is_default: true, is_active: true, version_count: 1, created_at: now() };

export const forecastTutorial = {
  id: 'build-forecast',
  title: 'Build a forecast',
  summary: 'Write down what you expect to earn, copy it into a second version and compare the two.',
  page: ROUTES.planningForecasts,
  permissions: [PERMISSIONS.reportingForecastsRead, PERMISSIONS.reportingForecastsManage],
  createPractice() {
    let forecast = null;
    let versions = [];
    const path = `${FORECASTS}/${forecastId}/versions`;
    const change = (versionId, changes) => { versions = versions.map((entry) => (entry.id === versionId ? { ...entry, ...changes } : entry)); return wrap(versions.find((entry) => entry.id === versionId)); };
    return practice([
      get(`${FORECASTS}/scenarios`, () => wrap([expected])),
      get(`${FORECASTS}/scenarios/stats`, () => wrap([])),
      get(FORECASTS, () => wrap(forecast ? [forecast] : [])),
      post(FORECASTS, (body) => {
        forecast = { id: forecastId, name: body.name, fiscal_year: body.fiscalYear, currency_code: body.currencyCode, status: body.status, created_at: now(), updated_at: now() };
        return wrap(forecast);
      }),
      get(`${FORECASTS}/${forecastId}/compare`, () => wrap({
        forecastId, baseVersionId: firstForecast, compareVersionId: secondForecast, periodId: null,
        lines: [
          { account_id: accounts.sales.id, account_code: accounts.sales.code, account_name: accounts.sales.name, base_amount: '20000.00', compare_amount: '20000.00', delta: '0.00' },
          { account_id: accounts.services.id, account_code: accounts.services.code, account_name: accounts.services.name, base_amount: '0.00', compare_amount: '4000.00', delta: '4000.00' }
        ]
      })),
      get(`${FORECASTS}/${forecastId}`, () => wrap({ ...forecast, versions })),
      post(path, (body) => {
        versions = [{ id: firstForecast, ...versionOf(body, { scenario_id: body.scenarioId ?? null, probability_weight: body.probabilityWeight ?? null }) }];
        return wrap(versions[0]);
      }),
      post(`${path}/${firstForecast}/lines`, (body) => change(firstForecast, { lines: lines(body, 'forecast') })),
      post(`${path}/${firstForecast}/copy`, (body) => {
        const copy = { ...versions[0], id: secondForecast, version_no: body.versionNo ?? 2, name: body.name };
        versions = [...versions, copy];
        return wrap(copy);
      }),
      post(`${path}/${secondForecast}/lines`, (body) => change(secondForecast, { lines: [...versions[1].lines, ...lines(body, 'forecast-2')] }))
    ]);
  },
  tryIt: { label: 'Build a real forecast', to: ROUTES.planningForecasts },
  doneMessage: 'You have seen how to build a forecast and compare two versions of it.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.planningForecasts), caption: 'Open Forecasts from the side menu.' },
    { do: 'click', find: button('New Forecast'), caption: 'Click New Forecast.' },
    { do: 'type', find: field('Forecast Name'), value: 'Sales Forecast', caption: 'Give the forecast a name.' },
    { do: 'type', find: field('Fiscal Year'), value: String(YEAR), caption: 'Enter the year.' },
    { do: 'choose', find: field('Currency'), value: currency(), caption: 'Choose the currency.' },
    { do: 'click', find: button('Create Forecast'), caption: 'Click Create Forecast.' },
    { do: 'click', find: pageLink(ROUTES.planningForecastDetail(forecastId)), caption: 'Open it.' },
    { do: 'click', find: button('New Version'), caption: 'Start the first version.' },
    { do: 'type', find: field('Version Name (Optional)'), value: 'Careful', caption: 'Name it, for example Careful.' },
    { do: 'click', find: button('Create Version'), caption: 'Click Create Version.' },
    { do: 'click', find: button('Add Lines'), caption: 'Add the amounts you expect.' },
    { do: 'choose', find: field('Account'), value: accounts.sales.id, caption: 'Choose the sales account.' },
    { do: 'choose', find: field('Period'), value: currentPeriodId, caption: 'Choose the month.' },
    { do: 'type', find: field('Amount'), value: '20000', caption: 'Enter what you expect to sell.' },
    { do: 'click', find: button('Add Lines'), caption: 'Click Add Lines to save it.' },
    { do: 'point', find: textOf('1 line'), caption: 'The first version is written.' },
    { do: 'click', find: button('Copy'), caption: 'To try other numbers, make a copy.' },
    { do: 'type', find: field('New Version Name'), value: 'Hopeful', caption: 'Name the copy, for example Hopeful.' },
    { do: 'click', find: button('Copy Version'), caption: 'Click Copy Version. You can then change its amounts.' },
    { do: 'click', find: tab('Compare'), caption: 'Open Compare to see the two side by side.' },
    { do: 'choose', find: field('Base Version'), value: firstForecast, caption: 'Choose the version to start from.' },
    { do: 'choose', find: field('Compare Version'), value: secondForecast, caption: 'Choose the one to compare with it.' },
    { do: 'click', find: button('Compare Versions'), caption: 'Click Compare Versions.' },
    { do: 'point', find: textOf(accounts.services.name), caption: 'You can see where the two versions differ.' }
  ]
};

/* ---------------------------------------------------- centers and projects */
const PROJECTS = `${BASE}/projects`;
const projectId = id('project');
const phaseId = id('phase');

export const centersProjectsTutorial = {
  id: 'centers-projects',
  title: 'Set up cost centers and projects',
  summary: 'Create a department to track costs for, then a project with its phases and tasks.',
  page: ROUTES.planningProjects,
  permissions: [PERMISSIONS.reportingCentersRead, PERMISSIONS.reportingCentersManage, PERMISSIONS.reportingProjectsRead, PERMISSIONS.reportingProjectsManage],
  createPractice() {
    let centers = [];
    let project = null;
    let phase = null;
    let task = null;
    return practice([
      get(`${BASE}/centers/all`, () => wrap(centers)),
      get(`${BASE}/centers/cost`, () => wrap(centers)),
      post(`${BASE}/centers/cost`, (body) => { centers = [center('center-1', body.code, body.name)]; return wrap(centers[0]); }),
      get(PROJECTS, () => wrap(project ? [project] : [])),
      post(PROJECTS, (body) => { project = { id: projectId, code: body.code, name: body.name, status: body.status, created_at: now(), updated_at: now() }; return wrap(project); }),
      get(`${PROJECTS}/${projectId}`, () => wrap(project)),
      get(`${PROJECTS}/${projectId}/phases`, () => wrap(phase ? [phase] : [])),
      post(`${PROJECTS}/${projectId}/phases`, (body) => {
        phase = { id: phaseId, project_id: projectId, code: body.code, name: body.name, status: body.status, start_date: body.start_date, end_date: body.end_date, created_at: now() };
        return wrap(phase);
      }),
      get(`${PROJECTS}/${projectId}/phases/${phaseId}/tasks`, () => wrap(task ? [task] : [])),
      post(`${PROJECTS}/${projectId}/phases/${phaseId}/tasks`, (body) => {
        task = { ...body, id: id('task'), project_id: projectId, phase_id: phaseId, created_at: now() };
        return wrap(task);
      })
    ]);
  },
  tryIt: { label: 'Create a real project', to: ROUTES.planningProjects },
  doneMessage: 'You have seen how to set up a cost center and a project. You can now choose them on bills, expenses and journals.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.planningCenters('cost')), caption: 'Open Centers from the side menu.' },
    { do: 'click', find: button('New Center'), caption: 'Click New Center.' },
    { do: 'type', find: field('Name'), value: shopFloor.name, caption: 'Name the department or branch you want to follow.' },
    { do: 'type', find: field('Code'), value: shopFloor.code, caption: 'Give it a short code.' },
    { do: 'click', find: button('Create Center'), caption: 'Click Create Center.' },
    { do: 'point', find: row(shopFloor.name), caption: 'The cost center is ready.' },
    { do: 'click', find: sideLink(ROUTES.planningProjects), caption: 'Now open Projects.' },
    { do: 'point', find: textOf('No projects yet'), caption: 'Your projects will be listed here.' },
    { do: 'click', find: button('New Project'), caption: 'Click New Project.' },
    { do: 'type', find: field('Project Name'), value: 'New Branch', caption: 'Name the project.' },
    { do: 'click', find: button('Create Project'), caption: 'Click Create Project.' },
    { do: 'click', find: pageLink(ROUTES.planningProjectDetail(projectId)), caption: 'Open the project.' },
    { do: 'click', find: button('New Phase'), caption: 'Split the work into phases.' },
    { do: 'type', find: field('Phase Name'), value: 'Prepare the building', caption: 'Name the first phase.' },
    { do: 'type', find: field('Phase Code'), value: 'PREP', caption: 'Give the phase a code.' },
    { do: 'click', find: button('Create Phase'), caption: 'Click Create Phase.' },
    { do: 'point', find: textOf('Prepare the building'), caption: 'The phase is part of the project.' },
    { do: 'click', find: button('Add Task'), caption: 'Add the work to be done in it.' },
    { do: 'type', find: field('Task Name'), value: 'Paint the shop', caption: 'Name the task.' },
    { do: 'type', find: field('Estimated Hours (Optional)'), value: '16', caption: 'Enter how long it should take.' },
    { do: 'click', find: button('Create Task'), caption: 'Click Create Task.' },
    { do: 'point', find: textOf('Paint the shop'), caption: 'The task is on the plan.' }
  ]
};

/* ------------------------------------------------------------- allocations */
const ALLOCATIONS = `${BASE}/allocations`;
const allocationId = id('allocation');

export const allocationTutorial = {
  id: 'allocate-costs',
  title: 'Share a cost between departments',
  summary: 'Set how a cost such as rent is shared, check the split and post it.',
  page: ROUTES.planningAllocations,
  permissions: [PERMISSIONS.reportingAllocationsRead, PERMISSIONS.reportingAllocationsManage],
  createPractice() {
    let base = null;
    let rule = null;
    const split = () => rule.payloadJson.targets.map((target, index) => ({ lineNo: index + 1, toAccountId: target.toAccountId, amount: 3000, weight: target.weight, notes: target.notes, dimensionJson: target.dimensionJson }));
    const allocation = (changes) => ({ id: allocationId, ruleId: rule.id, periodId: currentPeriodId, status: 'computed', payloadJson: { lines: split() }, ...changes });
    return practice([
      get(`${BASE}/centers/all`, () => wrap([shopFloor, office])),
      get(PROJECTS, () => wrap([])),
      get(`${ALLOCATIONS}/bases`, () => wrap(base ? [base] : [])),
      post(`${ALLOCATIONS}/bases`, (body) => { base = { id: id('base'), code: body.code, name: body.name, basis_type: body.basis_type, payloadJson: body.payloadJson, status: body.status, created_at: now(), updated_at: now() }; return wrap(base); }),
      get(`${ALLOCATIONS}/rules`, () => wrap(rule ? [rule] : [])),
      post(`${ALLOCATIONS}/rules`, (body) => { rule = { ...body, id: id('rule'), baseCode: base.code, created_at: now(), updated_at: now() }; return wrap(rule); }),
      post(`${ALLOCATIONS}/preview`, () => wrap([{ ruleId: rule.id, ruleCode: rule.code, ruleName: rule.name, baseAmount: 3000, totalWeight: 60, lines: split() }])),
      post(`${ALLOCATIONS}/compute`, () => wrap([allocation()])),
      post(`${ALLOCATIONS}/${allocationId}/approve`, () => wrap(allocation({ status: 'approved' }))),
      post(`${ALLOCATIONS}/${allocationId}/post`, () => wrap({ id: allocationId, status: 'posted', journalEntryId: id('allocation-journal') }))
    ]);
  },
  tryIt: { label: 'Share a real cost', to: ROUTES.planningAllocations },
  doneMessage: 'You have seen how to share a cost between departments. Add one target account for each department that should carry a part.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.planningAllocations), caption: 'Open Allocations from the side menu.' },
    { do: 'click', find: button('New Base'), caption: 'Start with what the cost is shared by. Click New Base.' },
    { do: 'type', find: field('Base Code'), value: 'STAFF', caption: 'Enter a short code.' },
    { do: 'type', find: field('Base Name'), value: 'Number of staff', caption: 'Name it, for example Number of staff.' },
    { do: 'choose', find: field('Unit'), value: 'headcount', caption: 'Choose what is counted.' },
    { do: 'click', find: button('Create Base'), caption: 'Click Create Base.' },
    { do: 'click', find: tab('Allocation Rules'), caption: 'Now open Allocation Rules.' },
    { do: 'click', find: button('New Rule'), caption: 'Click New Rule.' },
    { do: 'type', find: field('Rule Code'), value: 'RENT', caption: 'Give the rule a code.' },
    { do: 'type', find: field('Rule Name'), value: 'Share the rent', caption: 'Name the rule.' },
    { do: 'choose', find: field('Allocation Base'), value: id('base'), caption: 'Choose the base you created.' },
    { do: 'choose', find: field('Source Account'), value: accounts.rent.id, caption: 'Choose the cost to share.' },
    { do: 'click', find: button('Add Target Account'), caption: 'Say who carries the cost.' },
    { do: 'choose', find: field('Target Account'), value: accounts.rent.id, caption: 'Choose the account to charge.' },
    { do: 'type', find: field('Weight'), value: '60', caption: 'Enter its share, here the number of staff.' },
    { do: 'choose', find: field('Target cost center'), value: shopFloor.id, caption: 'Choose the department.' },
    { do: 'click', find: button('Add Target'), caption: 'Click Add Target. Repeat this for each department.' },
    { do: 'click', find: button('Create Rule'), caption: 'Click Create Rule.' },
    { do: 'point', find: row('Share the rent'), caption: 'The rule is saved.' },
    { do: 'click', find: tab('Compute & Preview'), caption: 'Open Compute & Preview.' },
    { do: 'choose', find: field('Period'), value: currentPeriodId, caption: 'Choose the period to check.' },
    { do: 'click', find: button('Generate Preview'), caption: 'Click Generate Preview to see the split first.' },
    { do: 'choose', find: field('Period', 1), value: currentPeriodId, caption: 'If it looks right, choose the period on this side too.' },
    { do: 'click', find: button('Compute Allocations'), caption: 'Click Compute Allocations.' },
    { do: 'click', find: button('Approve'), caption: 'Someone other than the person who prepared it approves it.' },
    { do: 'click', find: button('Post'), caption: 'Click Post.' },
    { do: 'click', find: button('Post to Journal'), caption: 'Click Post to Journal. The cost is now shared in your books.' }
  ]
};

/* -------------------------------------------------------------------- KPIs */
const KPIS = `${BASE}/kpis`;

export const kpiTutorial = {
  id: 'track-kpis',
  title: 'Track KPIs',
  summary: 'Choose a figure to watch, such as sales, and work out its value for a period.',
  page: ROUTES.planningKpis,
  permissions: [PERMISSIONS.reportingKpisRead, PERMISSIONS.reportingKpisManage],
  createPractice() {
    let definition = null;
    let value = null;
    return practice([
      get(`${KPIS}/definitions`, () => wrap(definition ? [definition] : [])),
      post(`${KPIS}/definitions`, (body) => {
        definition = { id: id('kpi'), code: body.code, name: body.name, kpi_type: body.kpiType, status: body.status, account_id: body.accountId, category: body.category };
        return wrap(definition);
      }),
      get(`${KPIS}/values`, () => wrap(value ? [value] : [])),
      post(`${KPIS}/values/compute`, (body) => {
        value = { id: id('kpi-value'), kpi_definition_id: definition.id, period_id: body.periodId, as_of_date: body.asOfDate ?? isoDay(), value: '18500.00' };
        return wrap([value]);
      })
    ]);
  },
  tryIt: { label: 'Add a real KPI', to: ROUTES.planningKpis },
  doneMessage: 'You have seen how to track a KPI. Compute it again after each period to see how it moves.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.planningKpis), caption: 'Open KPIs from the side menu.' },
    { do: 'click', find: button('New KPI'), caption: 'Click New KPI.' },
    { do: 'type', find: field('Code'), value: 'SALES', caption: 'Enter a short code.' },
    { do: 'type', find: field('Name'), value: 'Monthly sales', caption: 'Name the figure you want to watch.' },
    { do: 'choose', find: field('Account'), value: accounts.sales.id, caption: 'Choose the account it comes from.' },
    { do: 'click', find: button('Save KPI'), caption: 'Click Save KPI.' },
    { do: 'click', find: tab('Values'), caption: 'Open Values.' },
    { do: 'choose', find: field('Period'), value: lastPeriodId, caption: 'Choose the month to look at.' },
    { do: 'click', find: button('Compute'), caption: 'Click Compute.' },
    { do: 'point', find: row('Monthly sales'), caption: 'Here is the value for that month.' }
  ]
};

/* ----------------------------------------------------------- saved reports */
const REPORTS = `${BASE}/saved-reports`;

export const savedReportTutorial = {
  id: 'save-report',
  title: 'Save and run a report',
  summary: 'Save a report under your own name, then open it with one click.',
  page: ROUTES.planningSavedReports,
  permissions: [PERMISSIONS.reportingReportsRead, PERMISSIONS.reportingReportsManage, PERMISSIONS.reportingManagementRead],
  createPractice() {
    let report = null;
    let templateKey = null;
    return practice([
      get(REPORTS, () => wrap(report ? [report] : [])),
      post(REPORTS, (body) => {
        templateKey = body.templateKey;
        report = { id: id('saved-report'), name: body.name, folder: body.folder, is_archived: false, created_at: now() };
        return wrap({ report, version: { id: id('saved-report-version'), version_number: 1, kind: 'management', template_key: templateKey } });
      }),
      post(`${REPORTS}/${id('saved-report')}/run`, () => wrap({ id: id('saved-report-run'), status: 'completed', output_json: { kind: 'management', templateKey, parameters: {} } })),
      get(`${BASE}/centers/all`, () => wrap({ cost: [shopFloor, office], profit: [], investment: [] })),
      get(PROJECTS, () => wrap([])),
      get(`${BASE}/management/cost-center-summary`, () => wrap([
        { cost_center_id: shopFloor.id, debit_total: '4200.00', credit_total: '18500.00', net_total: '14300.00' },
        { cost_center_id: office.id, debit_total: '5100.00', credit_total: '0.00', net_total: '-5100.00' }
      ]))
    ]);
  },
  tryIt: { label: 'Save a real report', to: ROUTES.planningSavedReports },
  doneMessage: 'You have seen how to save a report and run it again whenever you need it.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.planningSavedReports), caption: 'Open Saved Reports from the side menu.' },
    { do: 'click', find: button('New report'), caption: 'Click New report.' },
    { do: 'type', find: field('Name'), value: 'Departments this month', caption: 'Give the report a name you will recognise.' },
    { do: 'choose', find: field('Report'), value: 'cost-center-summary', caption: 'Choose the report it opens.' },
    { do: 'click', find: button('Save report'), caption: 'Click Save report.' },
    { do: 'click', find: inRow('Departments this month', button('Run')), caption: 'Run it from the list.' },
    { do: 'choose', find: field('Period'), value: currentPeriodId, caption: 'The report opens. Choose the period.' },
    { do: 'click', find: button('Run'), caption: 'Click Run to get the figures.' },
    { do: 'point', find: row(shopFloor.name), caption: 'You can see what each department earned and spent.' }
  ]
};

/* -------------------------------------------------------------- dashboards */
const DASHBOARDS = `${BASE}/dashboards`;
const dashboardId = id('dashboard');
const metrics = [
  { key: 'accounting.revenue', label: 'Revenue', description: 'Income posted in the period', domain: 'Accounting', type: 'money', allowedVisualizations: ['kpi'], allowedGroupBy: [], defaultVisualization: 'kpi' },
  { key: 'receivables.outstanding', label: 'Money customers owe', description: 'Open customer invoices', domain: 'Receivables', type: 'money', allowedVisualizations: ['kpi'], allowedGroupBy: [], defaultVisualization: 'kpi' }
];
const figures = { 'accounting.revenue': 18500, 'receivables.outstanding': 6240 };

export const dashboardTutorial = {
  id: 'design-dashboard',
  title: 'Design a dashboard',
  summary: 'Create a dashboard and add the figures you want to see every day.',
  page: ROUTES.analyticsDashboards,
  permissions: [PERMISSIONS.reportingDashboardsRead, PERMISSIONS.reportingDashboardsManage],
  createPractice() {
    let dashboard = null;
    let widgets = [];
    const definition = () => ({ dashboard, widgets });
    const save = (body) => {
      dashboard = {
        id: dashboardId, name: body.name, description: body.description, visibility: body.visibility, version: (dashboard?.version ?? 0) + 1, status: 'active',
        default_filters_json: body.defaultFilters, layout_json: { typography: {}, charts: {} }, can_edit: true, is_owner: true, updated_at: now()
      };
      widgets = body.widgets.map((widget, index) => ({
        id: id(`widget-${index}`), title: widget.title, metric_key: widget.metricKey, visualization: widget.visualization, widget_type: widget.visualization, config_json: widget.config, position_json: widget.position
      }));
      return wrap(definition());
    };
    return practice([
      get(DASHBOARDS, () => wrap(dashboard ? [dashboard] : [])),
      get(`${DASHBOARDS}/templates`, () => wrap([])),
      get(`${DASHBOARDS}/metrics`, () => wrap(metrics)),
      post(`${DASHBOARDS}/metrics/execute-one`, (body) => wrap({
        metric: metrics.find((metric) => metric.key === body.key), data: { kind: 'scalar', value: figures[body.key], currencyCode: currency() }, generatedAt: now()
      })),
      post(DASHBOARDS, save),
      get(`${DASHBOARDS}/${dashboardId}`, () => wrap(definition())),
      get(`${DASHBOARDS}/${dashboardId}/placements`, () => wrap([])),
      { method: 'put', path: `${DASHBOARDS}/${dashboardId}/design`, reply: save }
    ]);
  },
  tryIt: { label: 'Design a real dashboard', to: ROUTES.analyticsDashboards },
  doneMessage: 'You have seen how to design a dashboard. Drag a card to move it, and use Display to show the dashboard on another page.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.analyticsDashboards), caption: 'Open Analytics from the side menu.' },
    { do: 'click', find: button('New dashboard'), caption: 'Click New dashboard.' },
    { do: 'type', find: field('Name'), value: 'My Business Today', caption: 'Name the dashboard.' },
    { do: 'click', find: button('Create & design'), caption: 'Click Create & design.' },
    { do: 'click', find: buttonWith('Income posted in the period'), caption: 'Pick a figure from the library to add it.' },
    { do: 'click', find: buttonWith('Open customer invoices'), caption: 'Add another one.' },
    { do: 'click', find: button('Save now'), caption: 'It saves by itself, but you can click Save now.' },
    { do: 'click', find: button('Preview'), caption: 'Click Preview to see it as others will.' },
    { do: 'point', find: textOf('Money customers owe'), caption: 'Your dashboard is ready.' }
  ]
};

/* -------------------------------------------------------- vendor tax forms */
const FORMS = '/modules/integrations/tax-forms';

export const vendorTaxFormsTutorial = {
  id: 'vendor-tax-forms',
  title: 'Prepare vendor tax forms',
  summary: 'Mark a vendor for the yearly forms and prepare the totals you paid them.',
  page: ROUTES.reportVendorTaxForms,
  permissions: [PERMISSIONS.taxFormsRead, PERMISSIONS.taxFormsManage],
  createPractice() {
    let run = null;
    let profile = null;
    const vendor = vendors[0];
    return practice([
      get(`${FORMS}/runs`, () => ({ data: run ? [run] : [] })),
      post(`${FORMS}/runs`, (body) => { run = { id: id('tax-form-run'), tax_year: body.taxYear, form_type: body.formType, status: 'draft', form_count: 0, generated_at: null }; return run; }),
      post(`${FORMS}/runs/${id('tax-form-run')}/generate`, () => { run = { ...run, status: 'generated', form_count: 1, generated_at: now() }; return run; }),
      get(`${FORMS}/runs/${id('tax-form-run')}/forms`, () => [{ id: id('tax-form'), vendor_id: vendor.id, vendor_code: vendor.code, vendor_name: vendor.name, totals: { paid_total: 24300 } }]),
      get(`${FORMS}/vendors/${vendor.id}/profile`, () => profile),
      { method: 'put', path: `${FORMS}/vendors/${vendor.id}/profile`, reply: (body) => { profile = { vendor_id: vendor.id, legal_name: body.legalName, tin: body.tin, is_reportable: body.isReportable }; return profile; } }
    ]);
  },
  tryIt: { label: 'Prepare the real forms', to: ROUTES.reportVendorTaxForms },
  doneMessage: 'You have seen how to prepare the yearly vendor forms. Download the CSV from the same row to send it on.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.reportVendorTaxForms), caption: 'Open Vendor Tax Forms from the side menu.' },
    { do: 'click', find: tab('Vendor details'), caption: 'Start with Vendor details.' },
    { do: 'choose', find: field('Vendor'), value: vendors[0].id, caption: 'Choose the vendor.' },
    { do: 'choose', find: field('Include in the yearly forms'), value: 'true', caption: 'Choose Yes to include them.' },
    { do: 'type', find: field('Legal name'), value: 'City Supplies Ltd (sample)', caption: 'Enter the name on their registration.' },
    { do: 'type', find: field('Tax identification number (TIN)'), value: 'C0000000000', caption: 'Enter their TIN.' },
    { do: 'click', find: button('Save details'), caption: 'Click Save details.' },
    { do: 'click', find: tab('Yearly forms'), caption: 'Open Yearly forms.' },
    { do: 'type', find: field('Tax year'), value: String(YEAR), caption: 'Enter the tax year.' },
    { do: 'click', find: button('Prepare forms'), caption: 'Click Prepare forms.' },
    { do: 'click', find: inRow(String(YEAR), button('View forms')), caption: 'View what was prepared.' },
    { do: 'point', find: row(vendors[0].name), caption: 'You see the total paid to each vendor.' }
  ]
};
