import test from 'node:test';
import assert from 'node:assert/strict';
import { localPage, readAllPages, readPage, rowsOf } from '../shared/paging/listPage.js';
import { matchOptions } from '../shared/utils/options.js';
import { indexTutorials } from '../shared/tutorials/tutorials.js';
import { TUTORIAL_INDEX } from '../shared/tutorials/tutorialIndex.js';

const records = Array.from({ length: 450 }, (_, index) => ({
  id: index + 1, code: `INV-${String(index + 1).padStart(4, '0')}`, status: index % 3 ? 'issued' : 'draft'
}));

/** Answers as the server does: one page, with the totals in a header. */
function server() {
  const asked = [];
  return {
    asked,
    get: async (_url, { params }) => {
      asked.push(params);
      const page = localPage(records, { limit: params.page_size, offset: params.page_offset, search: params.page_search, status: params.page_status });
      return { data: { data: page.rows }, headers: { 'x-paging': JSON.stringify({ total: page.total, counts: page.counts }) } };
    }
  };
}
const list = async (http) => (await http.get('/invoices', { params: { customerId: 7 } })).data;

test('a list asks the server for one page and keeps the filters of the page', async () => {
  const http = server();
  const page = await readPage(http, list, { limit: 50, offset: 100, search: '', status: 'draft' });
  assert.equal(page.rows.length, 50);
  assert.equal(page.total, 150);
  assert.deepEqual(page.counts, { all: 450, draft: 150, issued: 300 });
  assert.deepEqual(http.asked, [{ customerId: 7, page_size: 50, page_offset: 100, page_status: 'draft' }]);
});

test('an export reads every page once', async () => {
  const http = server();
  const all = await readAllPages(http, list);
  assert.deepEqual(all.map((row) => row.id), records.map((row) => row.id));
  assert.equal(http.asked.length, 3);
});

test('a reply without totals is paged and searched in the browser', async () => {
  const http = { get: async () => ({ data: records, headers: {} }) };
  const page = await readPage(http, list, { limit: 50, offset: 0, search: 'inv-000', status: '' });
  assert.equal(page.total, 9);
  assert.equal(page.counts.all, 450);
  assert.equal((await readAllPages(http, list)).length, 450);
});

test('rows are found in every shape a list reply has', () => {
  const rows = [{ id: 1 }];
  for (const reply of [rows, { data: rows }, { items: rows }, { rows }, { data: { items: rows } }, { data: { data: rows } }, Object.assign([], { data: rows })]) {
    assert.deepEqual(rowsOf(reply), rows);
  }
  assert.deepEqual(rowsOf(undefined), []);
});

test('typing finds options by any part of the label, best matches first', () => {
  const options = ['C-01 — Accra Traders', 'C-02 — Kumasi Stores', 'C-03 — Trade House', 'Tra Ventures'].map((label) => ({ value: label, label }));
  assert.deepEqual(matchOptions(options, 'tra').map((option) => option.label), ['Tra Ventures', 'C-01 — Accra Traders', 'C-03 — Trade House']);
  assert.deepEqual(matchOptions(options, 'stores c-02').map((option) => option.label), ['C-02 — Kumasi Stores']);
  assert.equal(matchOptions(options, ' '), options);
});

test('the tutorial index matches the tutorials', () => {
  assert.deepEqual(TUTORIAL_INDEX, indexTutorials());
});
