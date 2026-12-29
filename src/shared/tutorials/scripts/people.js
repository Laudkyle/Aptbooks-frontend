import { PERMISSIONS } from '../../../app/constants/permissions.js';
import { ROUTES } from '../../../app/constants/routes.js';
import { accounts, byId, currentPeriodId, get, id, isoDay, now, periods, post, practice } from '../sampleData.js';
import { button, field, inRow, row, sideLink, within } from '../tutorialEngine.js';

const HR = '/modules/hr';
const departments = [{ id: id('department'), code: 'OPS', name: 'Operations', status: 'active' }];
const positions = [{ id: id('position'), code: 'OFF', name: 'Office Assistant', status: 'active' }];
const employee = {
  id: id('employee'), employee_no: 'EMP-001', first_name: 'Ama', last_name: 'Mensah', department_name: 'Operations', position_name: 'Office Assistant',
  base_salary_amount: '2500.00', base_salary_currency: 'GHS', bank_name: 'GCB Bank', status: 'active'
};
const lookups = [
  get(`${HR}/departments`, () => departments), get(`${HR}/positions`, () => positions)
];

export const addEmployeeTutorial = {
  id: 'add-employee',
  title: 'Add an employee',
  summary: 'Save a new member of staff with their salary, and make them active.',
  permissions: [PERMISSIONS.hrEmployeesRead, PERMISSIONS.hrEmployeesManage],
  createPractice() {
    let list = [];
    const newId = id('employee-new');
    return practice([
      ...lookups,
      get(`${HR}/employees`, () => list),
      post(`${HR}/employees`, (body) => {
        list = [{ ...body, id: newId, department_name: byId(departments, body.department_id)?.name, position_name: byId(positions, body.position_id)?.name }];
        return list[0];
      }),
      post(`${HR}/employees/${newId}/activate`, () => { list = [{ ...list[0], status: 'active' }]; return list[0]; })
    ]);
  },
  tryIt: { label: 'Add a real employee', to: ROUTES.hrEmployees },
  doneMessage: 'You have seen how to add an employee. Active employees are included when you run payroll.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.hrEmployees), caption: 'Open Employees from the side menu.' },
    { do: 'type', find: field('Employee No'), value: 'EMP-001', caption: 'Give the person a staff number.' },
    { do: 'type', find: field('First name'), value: 'Ama', caption: 'Enter their first name.' },
    { do: 'type', find: field('Last name'), value: 'Mensah', caption: 'Enter their last name.' },
    { do: 'type', find: field('Hire date'), value: isoDay(-10), caption: 'Enter the day they started.' },
    { do: 'choose', find: field('Department'), value: departments[0].id, caption: 'Choose their department.' },
    { do: 'choose', find: field('Position'), value: positions[0].id, caption: 'Choose their position.' },
    { do: 'type', find: field('Base salary'), value: 2500, caption: 'Enter their basic pay.' },
    { do: 'choose', find: field('Expense account'), value: accounts.salaries.id, caption: 'Choose the account for salary costs.' },
    { do: 'choose', find: field('Payable account'), value: accounts.salariesPayable.id, caption: 'Choose the account for salaries you still have to pay.' },
    { do: 'type', find: field('SSNIT number'), value: 'C000000000000', caption: 'Enter their SSNIT number, so pension payments can be reported.' },
    { do: 'click', find: button('Create employee'), caption: 'Click Create employee.' },
    { do: 'click', find: inRow('EMP-001', button('Activate')), caption: 'New employees start as drafts. Click Activate to include them in payroll.' },
    { do: 'point', find: row('EMP-001'), caption: 'The employee is active.' }
  ]
};

export const setUpPayTutorial = {
  id: 'set-up-pay',
  title: 'Set up pay',
  summary: 'Create an allowance, give it to an employee, and add a benefit and a statutory rule.',
  page: ROUTES.hrPayroll,
  permissions: [PERMISSIONS.hrPayrollRead, PERMISSIONS.hrPayrollManage],
  createPractice() {
    const store = { components: [], assignments: [], plans: [], rules: [] };
    const saver = (list, key) => (body) => { list.push({ status: 'active', ...body, id: id(key) }); return list.at(-1); };
    return practice([
      ...lookups,
      get(`${HR}/employees`, () => [employee]),
      get(`${HR}/payroll/components`, () => [...store.components]),
      post(`${HR}/payroll/components`, saver(store.components, 'component')),
      get(`${HR}/payroll/employee-components`, () => store.assignments.map((entry) => {
        const component = byId(store.components, entry.component_id);
        return { ...entry, component_name: component?.name, component_kind: component?.kind };
      })),
      post(`${HR}/payroll/employee-components`, saver(store.assignments, 'assignment')),
      get(`${HR}/payroll/runs`, () => []),
      get(`${HR}/benefits/plans`, () => [...store.plans]),
      post(`${HR}/benefits/plans`, saver(store.plans, 'plan')),
      get(`${HR}/statutory/rules`, () => [...store.rules]),
      post(`${HR}/statutory/rules`, saver(store.rules, 'rule'))
    ]);
  },
  tryIt: { label: 'Set up my payroll', to: ROUTES.hrPayroll },
  doneMessage: 'You have seen how to set up pay. Do this once, then change it only when pay or the law changes. The rates shown here are samples, so use the current official rates.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.hrPayroll), caption: 'Open Payroll from the side menu.' },
    { do: 'type', find: within('New payroll component', field('Code')), value: 'TRANS', caption: 'A component is one part of someone\'s pay. Give this allowance a code.' },
    { do: 'type', find: within('New payroll component', field('Name')), value: 'Transport allowance', caption: 'Name it.' },
    { do: 'point', find: within('New payroll component', field('Kind')), caption: 'Earning adds to pay. Deduction takes away from it.' },
    { do: 'choose', find: within('New payroll component', field('Expense account')), value: accounts.salaries.id, caption: 'Choose the account for the cost.' },
    { do: 'choose', find: within('New payroll component', field('Taxable')), value: 'true', caption: 'Say if tax is due on it.' },
    { do: 'click', find: button('Create component'), caption: 'Click Create component.' },
    { do: 'choose', find: within('Assign component to employee', field('Employee')), value: employee.id, caption: 'Now give it to an employee. Choose the person.' },
    { do: 'choose', find: within('Assign component to employee', field('Component')), value: id('component'), caption: 'Choose the allowance you just made.' },
    { do: 'type', find: within('Assign component to employee', field('Fixed amount')), value: 300, caption: 'Enter the amount they get.' },
    { do: 'click', find: button('Assign'), caption: 'Click Assign.' },
    { do: 'click', find: sideLink(ROUTES.hrBenefits), needs: PERMISSIONS.hrBenefitsManage, caption: 'Next, open Benefits.' },
    { do: 'type', find: within('New benefit plan', field('Code')), value: 'MED', caption: 'A benefit is something you and the employee both pay towards. Give it a code.' },
    { do: 'type', find: within('New benefit plan', field('Name')), value: 'Medical cover', caption: 'Name the benefit.' },
    { do: 'type', find: within('New benefit plan', field('Employer rate')), value: 5, caption: 'Enter the percentage the company pays.' },
    { do: 'type', find: within('New benefit plan', field('Employee rate')), value: 2, caption: 'Enter the percentage taken from the employee.' },
    { do: 'choose', find: within('New benefit plan', field('Expense account')), value: accounts.salaries.id, caption: 'Choose the cost account.' },
    { do: 'choose', find: within('New benefit plan', field('Liability account')), value: accounts.salariesPayable.id, caption: 'Choose the account for money still to be paid.' },
    { do: 'click', find: button('Create plan'), caption: 'Click Create plan.' },
    { do: 'click', find: sideLink(ROUTES.hrStatutory), needs: PERMISSIONS.hrStatutoryManage, caption: 'Last, open Statutory. These are deductions the law requires.' },
    { do: 'type', find: within('New statutory rule', field('Code')), value: 'SSNIT', caption: 'Enter a code for the rule.' },
    { do: 'type', find: within('New statutory rule', field('Name')), value: 'Social security', caption: 'Name the rule.' },
    { do: 'choose', find: within('New statutory rule', field('Rule type')), value: 'social_security', caption: 'Choose what kind of rule it is.' },
    { do: 'type', find: within('New statutory rule', field('Employee rate')), value: 5.5, caption: 'Enter the employee\'s percentage. Check the current official rate first.' },
    { do: 'type', find: within('New statutory rule', field('Employer rate')), value: 13, caption: 'Enter the employer\'s percentage.' },
    { do: 'choose', find: within('New statutory rule', field('Expense account')), value: accounts.salaries.id, caption: 'Choose the account for the employer\'s share.' },
    { do: 'choose', find: within('New statutory rule', field('Liability account')), value: accounts.salariesPayable.id, caption: 'Choose the account for money owed to the authority.' },
    { do: 'click', find: button('Create rule'), caption: 'Click Create rule.' },
    { do: 'point', find: within('Rules', row('SSNIT')), caption: 'The rule is saved. Payroll applies it to every run.' }
  ]
};

export const runPayrollTutorial = {
  id: 'run-payroll',
  title: 'Run payroll',
  summary: 'Work out the month\'s pay, get it approved and put it in your books.',
  permissions: [PERMISSIONS.hrPayrollRead, PERMISSIONS.hrPayrollManage],
  createPractice() {
    const runId = id('run');
    let run = null;
    const move = (patch) => () => { run = { ...run, ...patch }; return run; };
    const path = `${HR}/payroll/runs`;
    return practice([
      ...lookups,
      get(`${HR}/employees`, () => [employee]),
      get(path, () => (run ? [run] : [])),
      post(path, (body) => {
        run = { ...body, id: runId, period_code: periods()[0].code, status: 'draft', gross_amount: '0.00', net_amount: '0.00', journal_entry_id: null, created_at: now() };
        return run;
      }),
      post(`${path}/${runId}/calculate`, move({ status: 'calculated', gross_amount: '2800.00', net_amount: '2360.00' })),
      post(`${path}/${runId}/submit-for-approval`, move({ status: 'submitted' })),
      post(`${path}/${runId}/approve`, move({ status: 'approved' })),
      post(`${path}/${runId}/journal`, move({ journal_entry_id: id('payroll-journal') })),
      post(`${path}/${runId}/journal/post`, move({ status: 'posted' }))
    ]);
  },
  tryIt: { label: 'Open my payroll', to: ROUTES.hrPayroll },
  doneMessage: 'You have seen a full payroll run. After posting, pay the staff and record the payment.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.hrPayroll), caption: 'Open Payroll from the side menu.' },
    { do: 'choose', find: field('Accounting period'), value: currentPeriodId, caption: 'Under Create payroll run, choose the month you are paying for.' },
    { do: 'type', find: field('Pay date'), value: isoDay(), caption: 'Enter the day staff will be paid.' },
    { do: 'click', find: button('Create run'), caption: 'Click Create run.' },
    { do: 'click', find: within('Payroll runs', button('Calculate')), caption: 'The run appears in the list below. Click Calculate to work out everyone\'s pay.' },
    { do: 'point', find: within('Payroll runs', row(periods()[0].code)), caption: 'Check the gross and net totals. If something is wrong, fix it and calculate again.' },
    { do: 'click', find: within('Payroll runs', button('Submit')), caption: 'When it looks right, click Submit.' },
    { do: 'click', find: within('Payroll runs', button('Approve')), needs: PERMISSIONS.hrPayrollApprove, caption: 'The approver clicks Approve.' },
    { do: 'click', find: within('Payroll runs', button('Build journal')), caption: 'Click Build journal to prepare the entry for your books.' },
    { do: 'click', find: within('Payroll runs', button('Post')), caption: 'Click Post to record it.' },
    { do: 'point', find: within('Payroll runs', row(periods()[0].code)), caption: 'Payroll is finished for the month.' }
  ]
};
