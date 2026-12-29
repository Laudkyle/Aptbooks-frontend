import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relative) => fs.readFileSync(path.join(SRC, relative), 'utf8');

function pages(dir = path.join(SRC, 'features')) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return pages(full);
    return entry.name.endsWith('.jsx') ? [full] : [];
  });
}

test('every page that prints says which part of it goes on paper', () => {
  const printing = pages().filter((file) => fs.readFileSync(file, 'utf8').includes('window.print()'));
  assert.ok(printing.length >= 9);
  for (const file of printing) {
    // The register prints the receipt, which marks itself.
    assert.match(fs.readFileSync(file, 'utf8'), /<PrintArea|<SaleReceipt/, path.relative(SRC, file));
  }
  assert.match(read('features/commerce/components/SaleReceipt.jsx'), /<PrintArea paper="receipt"/);
});

test('every Print button does something', () => {
  for (const file of pages()) {
    for (const [tag] of fs.readFileSync(file, 'utf8').matchAll(/<Button\b[^\n]*leftIcon=\{Printer\}[^\n]*/g)) {
      const at = fs.readFileSync(file, 'utf8').indexOf(tag);
      const around = fs.readFileSync(file, 'utf8').slice(Math.max(0, at - 120), at + tag.length);
      assert.match(around, /onClick/, path.relative(SRC, file));
    }
  }
});

test('the print layout is started with the app and hides the app on paper', () => {
  assert.match(read('app/providers/AppProviders.jsx'), /startPrintLayout\(\)/);
  assert.match(read('index.css'), /print\/print\.css/);
  assert.match(read('shared/print/print.css'), /body\.print-ready > \*:not\(\.print-sheet\) \{ display: none !important; \}/);
});
