import test from 'node:test';
import assert from 'node:assert/strict';
import { activityAnalytics, activityLines, searchActivity } from '../features/accounting/balances/accountActivity.logic.mjs';

const row = (entry_no, entry_date, description, debit, credit, extra = {}) => ({
  journal_id: `j${entry_no}`, line_no: 1, entry_no, entry_date, description, debit, credit,
  currency_code: 'GHS', amount_base: Number(debit) ? debit : credit, ...extra
});
const lines = activityLines([
  row(88, '2026-01-05', 'Payment from Sunrise Stores', '1150.10', '0.00'),
  row(91, '2026-01-20', 'Paid City Supplies', '0.00', '690.20'),
  row(95, '2026-03-02', 'Dollar receipt', '100.00', '0.00', { currency_code: 'USD', fx_rate: '12.5', amount_base: '1250.00' })
], 'GHS');
const entries = (found) => found.map((line) => line.entryNo);

test('foreign lines are totalled in the base currency and keep the amount entered', () => {
  assert.equal(lines[2].debit, '1250.00');
  assert.deepEqual(lines[2].foreign, { currency: 'USD', amount: '100.00' });
  assert.equal(lines[0].foreign, null);
  const totals = activityAnalytics(lines);
  assert.deepEqual([totals.debit, totals.credit, totals.net, totals.netSide], ['2400.10', '690.20', '1709.90', 'debit']);
  assert.deepEqual(entries(totals.largest), [95, 88, 91]);
});

test('search finds entry numbers, words, dates and amounts, and needs every word', () => {
  assert.deepEqual(entries(searchActivity(lines, 'CITY supplies')), [91]);
  assert.deepEqual(entries(searchActivity(lines, '88')), [88]);
  assert.deepEqual(entries(searchActivity(lines, '1,150.10')), [88]);
  assert.deepEqual(entries(searchActivity(lines, '2026-03')), [95]);
  assert.deepEqual(entries(searchActivity(lines, 'usd')), [95]);
  assert.deepEqual(searchActivity(lines, 'sunrise supplies'), []);
  assert.equal(searchActivity(lines, '  '), lines);
});

test('the chart covers the whole period without gaps, also while searching', () => {
  const { grain, series } = activityAnalytics(searchActivity(lines, 'sunrise'), lines);
  assert.equal(grain, 'week');
  assert.equal(series.length, 9);
  assert.equal(series[0].start, '2026-01-05');
  assert.equal(series[0].debit, '1150.10');
  assert.ok(series.slice(1).every((point) => point.debit === '0.00' && point.credit === '0.00'));
});

test('the chart groups by day, month or year to suit the period, and copes with no lines', () => {
  const grain = (last) => activityAnalytics(activityLines([row(1, '2026-01-31', '', '1', '0'), row(2, last, '', '0', '1')], 'GHS')).grain;
  assert.deepEqual(['2026-02-10', '2026-12-31', '2032-01-01'].map(grain), ['day', 'month', 'year']);
  assert.deepEqual(activityAnalytics([]).series, []);
});
