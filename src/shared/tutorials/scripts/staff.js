import { PERMISSIONS } from '../../../app/constants/permissions.js';
import { ROUTES } from '../../../app/constants/routes.js';
import { byId, get, id, isoDay, lastPeriodId, periods, post, practice } from '../sampleData.js';
import { button, field, inRow, pageLink, row, sideLink, textOf, within } from '../tutorialEngine.js';

const HR = '/modules/hr';
const PAYROLL = `${HR}/payroll/ghana`;
const lastMonth = periods().find((entry) => entry.id === lastPeriodId);
const ama = { id: id('employee'), employee_no: 'EMP-001', first_name: 'Ama', last_name: 'Mensah', status: 'active' };

export const setUpStaffTutorial = {
  id: 'set-up-staff',
  title: 'Set up departments, positions and grades',
  summary: 'Create the structure your employees fit into, and the pay range for each level.',
  page: ROUTES.hrDepartments,
  permissions: [
    PERMISSIONS.hrDepartmentsRead, PERMISSIONS.hrDepartmentsManage, PERMISSIONS.hrGradesRead, PERMISSIONS.hrGradesManage, PERMISSIONS.hrPositionsRead,
    PERMISSIONS.hrPositionsManage
  ],
  createPractice() {
    const lists = { departments: [], grades: [], positions: [], 'compensation-bands': [] };
    const save = (name) => (body) => {
      const saved = {
        ...body, id: id(`staff-${name}`), status: 'active', department_name: byId(lists.departments, body.department_id)?.name, grade_name: byId(lists.grades, body.grade_id)?.name
      };
      lists[name] = [saved];
      return saved;
    };
    return practice(Object.keys(lists).flatMap((name) => [get(`${HR}/${name}`, () => lists[name]), post(`${HR}/${name}`, save(name))]));
  },
  tryIt: { label: 'Add your real departments', to: ROUTES.hrDepartments },
  doneMessage: 'You have seen how to set up departments, grades, positions and pay bands. You can now add your employees.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.hrDepartments), caption: 'Open Departments from the side menu.' },
    { do: 'type', find: field('Code'), value: 'OPS', caption: 'Enter a short code for the department.' },
    { do: 'type', find: field('Name'), value: 'Operations', caption: 'Enter its name.' },
    { do: 'click', find: button('Create'), caption: 'Click Create.' },
    { do: 'point', find: row('Operations'), caption: 'The department is saved.' },
    { do: 'click', find: sideLink(ROUTES.hrGrades), caption: 'Next, open Grades. A grade is a pay level.' },
    { do: 'type', find: within('New grade', field('Code')), value: 'G1', caption: 'Give the grade a code.' },
    { do: 'type', find: within('New grade', field('Name')), value: 'Junior staff', caption: 'Give it a name.' },
    { do: 'type', find: field('Min amount'), value: 2000, caption: 'Enter the lowest pay for this level.' },
    { do: 'type', find: field('Max amount'), value: 3500, caption: 'Enter the highest pay.' },
    { do: 'click', find: button('Create grade'), caption: 'Save the grade.' },
    { do: 'point', find: row('Junior staff'), caption: 'The grade is saved.' },
    { do: 'click', find: sideLink(ROUTES.hrPositions), caption: 'Now open Positions. A position is a job title.' },
    { do: 'type', find: within('New position', field('Code')), value: 'OFF', caption: 'Give the job a code.' },
    { do: 'type', find: within('New position', field('Name')), value: 'Office Assistant', caption: 'Enter the job title.' },
    { do: 'choose', find: field('Department'), value: id('staff-departments'), caption: 'Choose the department it is in.' },
    { do: 'choose', find: field('Grade'), value: id('staff-grades'), caption: 'Choose its pay level.' },
    { do: 'click', find: button('Create position'), caption: 'Save the position.' },
    { do: 'point', find: row('Office Assistant'), caption: 'The position is ready to give to an employee.' },
    { do: 'click', find: sideLink(ROUTES.hrCompensationBands), needs: PERMISSIONS.hrCompensationBandsManage, caption: 'To set pay ranges by week or by day, open Compensation Bands.' },
    { do: 'type', find: within('New compensation band', field('Code')), value: 'DAY-1', caption: 'Give the band a code.' },
    { do: 'type', find: within('New compensation band', field('Name')), value: 'Casual workers', caption: 'Say who it is for.' },
    { do: 'type', find: within('New compensation band', field('Min amount')), value: 60, caption: 'Enter the least you pay.' },
    { do: 'type', find: within('New compensation band', field('Max amount')), value: 120, caption: 'Enter the most you pay.' },
    { do: 'choose', find: field('Frequency'), value: 'daily', caption: 'Choose how often it is paid.' },
    { do: 'click', find: button('Create band'), caption: 'Save the band.' },
    { do: 'point', find: row('Casual workers'), caption: 'Your staff structure is ready.' }
  ]
};

export const payePensionsTutorial = {
  id: 'paye-pensions',
  title: 'File Ghana PAYE and pensions',
  summary: 'Prepare the monthly PAYE return, record that you filed it, and see the SSNIT schedule.',
  permissions: [PERMISSIONS.hrPayrollGhanaRead, PERMISSIONS.hrPayrollGhanaManage, PERMISSIONS.hrPayrollGhanaFile],
  createPractice() {
    const returnId = id('paye-return');
    let paye = null;
    const line = {
      id: id('paye-line'), employee_no: ama.employee_no, employee_name: 'Ama Mensah', employee_tax_id: 'P0000000000', ghana_card_pin: 'GHA-000000000-0', gross_pay: '2500.00',
      chargeable_income: '2362.50', total_paye: '268.88'
    };
    const move = (changes) => { paye = { ...paye, ...changes }; return paye; };
    const pension = {
      employee_no: ama.employee_no, first_name: ama.first_name, last_name: ama.last_name, ssnit_number: 'C000000000000', insurable_earnings: '2500.00', employee_contribution: '137.50',
      employer_contribution: '325.00', ssnit_tier1_payable: '337.50', tier2_payable: '125.00', tier2_scheme_name: 'Sample Pension Trust'
    };
    return practice([
      get(`${PAYROLL}/settings`, () => ({})),
      get(`${PAYROLL}/returns`, () => (paye ? [paye] : [])),
      get(`${PAYROLL}/remittances`, () => []),
      get(`${PAYROLL}/returns/${returnId}`, () => paye),
      get(`${PAYROLL}/pension-schedule`, () => ({ periodStart: lastMonth.start_date, periodEnd: lastMonth.end_date, lines: [pension], totals: pension })),
      post(`${PAYROLL}/returns`, (body) => {
        paye = {
          id: returnId, form_code: body.formCode, schedule_code: 'DT107A', period_start: body.periodStart, period_end: body.periodEnd, version_no: 1, total_paye: '268.88',
          status: 'draft', gra_reference: null, lines: [line]
        };
        return paye;
      }),
      post(`${PAYROLL}/returns/${returnId}/finalize`, () => move({ status: 'finalized' })),
      post(`${PAYROLL}/returns/${returnId}/filed`, (body) => move({ status: 'filed', gra_reference: body.graReference }))
    ]);
  },
  tryIt: { label: 'Prepare a real return', to: ROUTES.hrPayrollGhanaReturns },
  doneMessage: 'You have seen how to file PAYE and check pensions. To record the payments to GRA and SSNIT, open Remittances on the same page.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.hrPayrollGhana), caption: 'Open Ghana PAYE & Pensions from the side menu.' },
    { do: 'click', find: pageLink(ROUTES.hrPayrollGhanaReturns), caption: 'Choose PAYE Returns.' },
    { do: 'choose', find: field('Form'), value: 'DT107', caption: 'Choose the monthly form. DT108 is for the whole year.' },
    { do: 'type', find: field('Period start'), value: lastMonth.start_date, caption: 'Enter the first day of the month.' },
    { do: 'type', find: field('Period end'), value: lastMonth.end_date, caption: 'Enter the last day.' },
    { do: 'click', find: button('Prepare'), caption: 'Click Prepare. It uses the payroll you have posted.' },
    { do: 'click', find: inRow('DT107', button('Open')), caption: 'Open the return.' },
    { do: 'point', find: row('Ama Mensah'), caption: 'Check the tax for each employee. Everyone needs a TIN or a Ghana Card number.' },
    { do: 'point', find: button('Download DT107A'), caption: 'Download this schedule to upload on the GRA website.' },
    { do: 'click', find: button('Finalize return'), caption: 'When it is right, finalize it so it cannot change.' },
    { do: 'type', find: field('GRA filing reference'), value: 'GRA-55021', caption: 'After you file with GRA, enter the reference they give you.' },
    { do: 'click', find: button('Mark filed'), caption: 'Click Mark filed.' },
    { do: 'click', find: pageLink(ROUTES.hrPayrollGhanaPensions), caption: 'For pensions, open SSNIT / Tier 2.' },
    { do: 'type', find: field('Period start'), value: lastMonth.start_date, caption: 'Enter the start of the same month.' },
    { do: 'type', find: field('Period end'), value: lastMonth.end_date, caption: 'Enter the end of the month.' },
    { do: 'click', find: button('Load schedule'), caption: 'Click Load schedule.' },
    { do: 'point', find: row('Ama Mensah'), caption: 'This is what to pay to SSNIT and to your Tier 2 pension company.' }
  ]
};

export const leaveTutorial = {
  id: 'request-leave',
  title: 'Request and approve leave',
  summary: 'Give an employee their leave days, then record a request and approve it.',
  permissions: [PERMISSIONS.hrLeaveRead, PERMISSIONS.hrLeaveManage],
  createPractice() {
    const requestId = id('leave-request');
    const type = { id: id('leave-type'), code: 'ANN', name: 'Annual leave', unit: 'days', is_paid: true, status: 'active' };
    let balance = null;
    let request = null;
    const saveBalance = (body) => {
      balance = { id: id('leave-balance'), employee_id: ama.id, leave_type_id: type.id, leave_type_code: type.code, leave_type_name: type.name, balance_days: body.balance_days };
      return balance;
    };
    return practice([
      get(`${HR}/employees`, () => [ama]),
      get(`${HR}/leave/types`, () => [type]),
      get(`${HR}/leave/balances`, () => (balance ? [balance] : [])),
      get(`${HR}/leave/requests`, () => (request ? [request] : [])),
      post(`${HR}/leave/balances`, saveBalance),
      post(`${HR}/leave/balances/upsert`, saveBalance),
      post(`${HR}/leave/requests`, (body) => {
        request = { ...body, id: requestId, employee_no: ama.employee_no, first_name: ama.first_name, last_name: ama.last_name, leave_type_code: type.code, leave_type_name: type.name, status: 'draft' };
        return request;
      }),
      post(`${HR}/leave/requests/${requestId}/submit`, () => { request = { ...request, status: 'submitted' }; return request; }),
      post(`${HR}/leave/requests/${requestId}/approve`, () => {
        request = { ...request, status: 'approved' };
        balance = { ...balance, balance_days: Number(balance.balance_days) - Number(request.days) };
        return request;
      })
    ]);
  },
  tryIt: { label: 'Record a real request', to: ROUTES.hrLeave },
  doneMessage: 'You have seen how leave works. The days are taken off the employee’s balance when you approve.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.hrLeave), caption: 'Open Leave from the side menu.' },
    { do: 'choose', find: within('Set or edit leave balance', field('Employee')), value: ama.id, caption: 'First, give the employee their days. Choose the employee.' },
    { do: 'choose', find: within('Set or edit leave balance', field('Leave type')), value: id('leave-type'), caption: 'Choose the kind of leave.' },
    { do: 'type', find: field('Balance days'), value: 15, caption: 'Enter how many days they have this year.' },
    { do: 'click', find: button('Save balance'), caption: 'Save the balance.' },
    { do: 'choose', find: within('New leave request', field('Employee')), value: ama.id, caption: 'For a request, choose the employee.' },
    { do: 'choose', find: within('New leave request', field('Leave type')), value: id('leave-type'), caption: 'Choose the leave they are asking for.' },
    { do: 'type', find: field('Start date'), value: isoDay(7), caption: 'Enter the first day away.' },
    { do: 'type', find: field('End date'), value: isoDay(11), caption: 'Enter the last day away.' },
    { do: 'type', find: field('Days'), value: 5, caption: 'Enter how many working days that is.' },
    { do: 'click', find: button('Create request'), caption: 'Click Create request.' },
    { do: 'click', find: within('Leave requests', inRow('EMP-001', button('Submit'))), caption: 'Click Submit to send it for approval.' },
    { do: 'click', find: within('Leave requests', inRow('EMP-001', button('Approve'))), needs: PERMISSIONS.hrLeaveApprove, caption: 'The manager clicks Approve.' },
    { do: 'point', find: textOf('Approved'), caption: 'The leave is approved.' }
  ]
};
