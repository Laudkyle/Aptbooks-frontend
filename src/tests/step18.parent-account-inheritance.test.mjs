import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

test('quick account modal includes parent account and inherits type/category', () => {
  const src = read('src/shared/components/forms/AccountSelect.jsx');
  assert.match(src, /label="Parent account \(optional\)"/);
  assert.match(src, /accountTypeCodeOf\(parent\)/);
  assert.match(src, /categoryNameOf\(parent\)/);
  assert.match(src, /parentAccountId: form\.parentAccountId \|\| undefined/);
  assert.match(src, /categoryName: form\.categoryName\.trim\(\) \|\| undefined/);
  assert.match(src, /disabled=\{Boolean\(form\.parentAccountId\) \|\| typeOptions\.length === 1\}/);
});

test('full Chart of Accounts creation page derives type and category from selected parent', () => {
  const src = read('src/features/accounting/chartOfAccounts/pages/AccountCreate.jsx');
  assert.match(src, /Parent account \(optional\)/);
  assert.match(src, /onAccountSelect=\{\(parent\) =>/);
  assert.match(src, /setAccountTypeCode\(parentType\)/);
  assert.match(src, /setCategoryName\(parentCategory\)/);
  assert.match(src, /disabled=\{Boolean\(parentAccountId\)\}/);
});

test('existing account parent selector only offers compatible account types and excludes itself', () => {
  const src = read('src/features/accounting/chartOfAccounts/pages/AccountDetail.jsx');
  assert.match(src, /accountTypeCodes:/);
  assert.match(src, /excludeIds: \[id\]/);
});
