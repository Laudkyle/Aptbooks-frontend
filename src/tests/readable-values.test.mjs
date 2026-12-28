import test from 'node:test';
import assert from 'node:assert/strict';
import { cellText, formatDate } from '../shared/utils/formatDate.js';
import { plainText } from '../shared/utils/labels.js';

test('table cells show dates and quantities the way people read them', () => {
  assert.equal(cellText('2026-12-27'), formatDate('2026-12-27'));
  assert.equal(cellText('12.500000'), '12.50');
  assert.equal(cellText('INV-0001'), 'INV-0001');
});

test('server messages lose record ids and spell out codes and dates', () => {
  assert.equal(
    plainText('A budget is awaiting approval. (Budget ID: 92f01447-6a37-4beb-9054-edac8c72f057)'),
    'A budget is awaiting approval.'
  );
  assert.equal(
    plainText('Payroll Run b363e515-81d4-43a3-a08f-f06406b69afc awaiting approval'),
    'Payroll Run awaiting approval'
  );
  assert.equal(plainText('Model Change parameter_update on 2026-12-27'), `Model Change parameter update on ${formatDate('2026-12-27')}`);
});
