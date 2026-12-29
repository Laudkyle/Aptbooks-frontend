import { PERMISSIONS } from '../../../app/constants/permissions.js';
import { ROUTES } from '../../../app/constants/routes.js';
import { endpoints } from '../../api/endpoints.js';
import { currency, customers, get, id, isoDay, now, post, practice, vendors } from '../sampleData.js';
import { button, field, row, sideLink, textOf } from '../tutorialEngine.js';

const { ar, ap } = endpoints.reporting;
const BUCKETS = ['CURRENT', '1-30', '31-60', '61-90', '91-120', '120+'];
const add = (rows, bucket) => rows.reduce((sum, entry) => sum + Number(entry.buckets[bucket]), 0).toFixed(2);

/** One customer or vendor with its unpaid documents: [number, amount, days late, bucket]. */
const ageing = (kind, partner, documents) => {
  const [partnerKind, list] = kind === 'invoice' ? ['customer', 'invoices'] : ['vendor', 'bills'];
  const total = documents.reduce((sum, [, amount]) => sum + amount, 0).toFixed(2);
  const inBucket = (bucket) => documents.reduce((sum, [, amount, , name]) => sum + (name === bucket ? amount : 0), 0).toFixed(2);
  return {
    [`${partnerKind}_id`]: partner.id, [`${partnerKind}_name`]: partner.name, outstanding_total: total,
    buckets: { ...Object.fromEntries(BUCKETS.map((bucket) => [bucket, inBucket(bucket)])), total },
    [list]: documents.map(([number, amount, daysLate, bucket]) => ({
      [`${kind}_id`]: id(number), [`${kind}_no`]: number, [`${kind}_date`]: isoDay(-daysLate - 30), due_date: isoDay(-daysLate),
      currency_code: currency(), total: amount.toFixed(2), outstanding: amount.toFixed(2), days_past_due: Math.max(0, daysLate), bucket
    }))
  };
};
const report = (key, rows) => () => ({
  data: { [key]: rows, as_of_date: isoDay(), totals: Object.fromEntries([...BUCKETS, 'total'].map((bucket) => [bucket, add(rows, bucket)])) }
});

export const ageingTutorial = {
  id: 'ageing-reports',
  title: 'See who owes you and who you owe',
  summary: 'Read the customer and vendor ageing reports.',
  permissions: [PERMISSIONS.reportingArRead],
  createPractice: () => practice([
    get(ar.agedReceivables({}), report('customers', [
      ageing('invoice', customers[0], [['INV-0007', 5000, -10, 'CURRENT'], ['INV-0004', 2500, 12, '1-30']]),
      ageing('invoice', customers[1], [['INV-0002', 4000, 41, '31-60']])
    ])),
    get(ap.agedPayables({}), report('vendors', [
      ageing('bill', vendors[0], [['BILL-0008', 3000, -5, 'CURRENT'], ['BILL-0003', 1400, 9, '1-30']])
    ])),
    get(endpoints.reporting.config.agingBucketSets, () => ({ data: [] }))
  ]),
  tryIt: { label: 'Open my customer ageing', to: ROUTES.reportArAging },
  doneMessage: 'You have seen both ageing reports. Look at them every week, so late invoices are chased and bills are paid on time.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.reportArAging), caption: 'Open AR Aging from the side menu. It shows what customers owe you.' },
    { do: 'type', find: field('As of date'), value: isoDay(), caption: 'Choose the date to look at. Today is the usual choice.' },
    { do: 'point', find: row(customers[0].name), caption: 'Each row is a customer. The columns show how late the money is.' },
    { do: 'point', find: row(customers[1].name), caption: 'This customer has invoices more than 30 days late. Chase these first.' },
    { do: 'point', find: button('Export CSV'), caption: 'Export CSV saves the report, so you can open it in Excel.' },
    { do: 'click', find: sideLink(ROUTES.reportApAging), needs: PERMISSIONS.reportingApRead, caption: 'Now open AP Aging. It shows what you owe your vendors.' },
    { do: 'point', find: row(vendors[0].name), caption: 'It reads the same way. Pay the oldest amounts first to stay on good terms.' }
  ]
};

export const customerStatementTutorial = {
  id: 'customer-statement',
  title: 'Send a customer statement',
  summary: 'Create a statement of what a customer owes and email it to them.',
  permissions: [PERMISSIONS.reportingArRead, PERMISSIONS.partnersRead],
  createPractice() {
    const line = (days, type, reference, description, debit, credit, balance) => ({ date: isoDay(days), type, reference, description, debit, credit, balance });
    return practice([
      get(ar.customerStatement({}), () => ({
        data: {
          customer: { id: customers[0].id, name: customers[0].name }, from: `${isoDay().slice(0, 4)}-01-01`, to: isoDay(), opening_balance: 0, closing_balance: 1150,
          lines: [
            line(-20, 'invoice', 'INV-0001', 'Office chairs', 2500, 0, 2500),
            line(-8, 'receipt', 'RCT-0001', 'Bank transfer', 0, 1350, 1150)
          ]
        }
      })),
      post(ar.customerStatementEmail, () => ({ data: { sentTo: 'the customer', id: id('email'), at: now() } }))
    ]);
  },
  tryIt: { label: 'Create a real statement', to: ROUTES.reportArCustomerStatement },
  doneMessage: 'You have seen how to send a statement. Many businesses send one to each customer at the end of the month.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.reportArCustomerStatement), caption: 'Open Customer Statements from the side menu.' },
    { do: 'choose', find: field('Customer'), value: customers[0].id, caption: 'Choose the customer.' },
    { do: 'type', find: field('Start date'), value: isoDay(-30), caption: 'Choose the first day to include.' },
    { do: 'type', find: field('End date'), value: isoDay(), caption: 'Choose the last day.' },
    { do: 'click', find: button('Generate statement'), caption: 'Click Generate statement.' },
    { do: 'point', find: textOf('Amount due'), caption: 'Amount due is what the customer still has to pay.' },
    { do: 'point', find: row('INV-0001'), caption: 'Every invoice and payment in the period is listed.' },
    { do: 'click', find: button('Email'), caption: 'Click Email to send it. You can also print it.' },
    { do: 'click', find: button('Send'), caption: 'Check the customer and dates, then click Send.' },
    { do: 'point', find: textOf('Amount due'), caption: 'The statement goes to the email address saved for the customer.' }
  ]
};
