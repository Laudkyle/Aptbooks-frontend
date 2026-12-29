import { orgStore } from '../../app/store/org.store.js';
import { formatDateTime } from '../utils/formatDate.js';
import { PRINT_DONE, PRINT_START } from './printEvents.js';

// Usable widths in CSS pixels: A4 less its 12 mm margins, and an 80 mm till roll less 3 mm each side.
const PORTRAIT_WIDTH = 703;
const LANDSCAPE_WIDTH = 1031;
const PX_PER_MM = 96 / 25.4;

const SCREEN_ONLY = 'nav, [role="tablist"], [role="tooltip"], [data-print-hide], .print\\:hidden, .fixed, script, iframe';

const textOf = (node) => (node.textContent || '').trim();

function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text) node.textContent = text;
  return node;
}

/** The marked area when the page has one, otherwise the page's own content without the app around it. */
function findSource() {
  const areas = document.querySelectorAll('[data-print-area]');
  if (areas.length) return { node: areas[areas.length - 1], isArea: true };
  // A workspace has its own <main> inside the app's, so the last one is the innermost.
  const mains = document.querySelectorAll('main');
  return mains.length ? { node: mains[mains.length - 1], isArea: false } : null;
}

function valueOf(control) {
  if (control.tagName === 'SELECT') return control.value ? control.selectedOptions[0]?.textContent ?? '' : '';
  if (['search', 'file', 'password', 'hidden'].includes(control.type)) return '';
  return control.value;
}

/** Takes out a part together with any box or icon left with nothing else in it. */
function removeWithWrapper(part, copy) {
  let target = part;
  while (target.parentElement && target.parentElement !== copy && !target.parentElement.closest('td, th')
    && textOf(target.parentElement) === textOf(target) && target.parentElement.querySelectorAll('input, select, textarea, img').length <= 1) {
    target = target.parentElement;
  }
  target.remove();
}

/** Shows each field as plain text. A copied field would lose what was typed or chosen in it. */
function writeOutFields(source, copy) {
  const originals = source.querySelectorAll('input, select, textarea');
  copy.querySelectorAll('input, select, textarea').forEach((control, index) => {
    const original = originals[index];
    if (original.type === 'checkbox' || original.type === 'radio') {
      control.toggleAttribute('checked', original.checked);
      return;
    }
    const value = valueOf(original);
    if (value) control.replaceWith(element('span', 'print-value', value));
    else removeWithWrapper(control.closest('label') ?? control, copy);
  });
}

function removeButtons(copy) {
  copy.querySelectorAll('button, [role="button"]').forEach((button) => {
    // Text in a table cell, or a whole card, is content that happens to be clickable.
    const isContent = textOf(button) && (button.closest('td, th') || button.querySelector('div, p'));
    if (!isContent) button.remove();
  });
}

/** Drops columns that held only row buttons, such as "Actions". */
function removeEmptyColumns(copy) {
  copy.querySelectorAll('table').forEach((table) => {
    const headRow = table.tHead?.rows[0];
    const rows = [...table.tBodies].flatMap((body) => [...body.rows]);
    if (!headRow || !rows.length || table.querySelector('[colspan]:not([colspan="1"])')) return;
    for (let index = headRow.cells.length - 1; index >= 0; index -= 1) {
      const isActions = /^(actions?)?$/i.test(textOf(headRow.cells[index]));
      const isEmpty = rows.every((row) => !row.cells[index] || (!textOf(row.cells[index]) && !row.cells[index].querySelector('img, svg, input')));
      if (isActions && isEmpty) [...table.rows].forEach((row) => row.cells[index]?.remove());
    }
  });
}

function removeEmptyBoxes(copy) {
  copy.querySelectorAll('section, .app-surface, .app-card, .border[class*="rounded"]').forEach((box) => {
    if (!textOf(box) && !box.querySelector('img, svg, input')) box.remove();
  });
}

function buildSheet({ node, isArea }) {
  const paper = node.dataset.printArea === 'receipt' ? 'receipt' : 'report';
  const sheet = element('div', `print-sheet print-sheet-${paper}`);
  const copy = node.cloneNode(true);
  writeOutFields(node, copy);
  copy.querySelectorAll(SCREEN_ONLY).forEach((part) => part.remove());
  removeButtons(copy);
  removeEmptyColumns(copy);
  removeEmptyBoxes(copy);

  const body = element('div', 'print-body');
  body.append(...copy.childNodes);

  if (paper === 'report') {
    const heading = element('header', 'print-heading');
    const organization = orgStore.getState().currentOrg?.name;
    if (organization) heading.append(element('div', 'print-organization', organization));
    if (isArea && node.dataset.printTitle) heading.append(element('h1', 'print-title', node.dataset.printTitle));
    if (isArea && node.dataset.printSubtitle) heading.append(element('p', 'print-subtitle', node.dataset.printSubtitle));
    heading.append(element('p', 'print-printed-at', `Printed ${formatDateTime(new Date())}`));
    sheet.append(heading, body);
  } else {
    sheet.append(body);
  }
  return { sheet, paper };
}

function widestPart(sheet) {
  return Math.max(sheet.scrollWidth, ...[...sheet.querySelectorAll('table')].map((table) => table.offsetWidth));
}

/** Lays the sheet out off screen to choose the page: roll length, or upright, sideways, or shrunk to fit. */
function pageRule(sheet, paper) {
  sheet.classList.add('print-measuring');
  try {
    if (paper === 'receipt') {
      const height = Math.ceil(sheet.offsetHeight / PX_PER_MM) + 10;
      return `@page { size: 80mm ${Math.max(height, 81)}mm; margin: 3mm; }`;
    }
    const pageNumber = '@bottom-right { content: "Page " counter(page) " of " counter(pages); font: 8pt sans-serif; color: #64748b; }';
    sheet.style.width = `${PORTRAIT_WIDTH}px`;
    if (widestPart(sheet) <= PORTRAIT_WIDTH + 1) return `@page { margin: 12mm; ${pageNumber} }`;
    sheet.style.width = `${LANDSCAPE_WIDTH}px`;
    const widest = widestPart(sheet);
    if (widest > LANDSCAPE_WIDTH + 1) sheet.style.zoom = String(LANDSCAPE_WIDTH / widest);
    return `@page { size: A4 landscape; margin: 12mm; ${pageNumber} }`;
  } finally {
    sheet.classList.remove('print-measuring');
    sheet.style.width = '';
  }
}

/** Makes every print, from a button or from Ctrl+P, put out a clean sheet instead of the app screen. */
export function startPrintLayout() {
  let undo = null;

  const restore = () => {
    undo?.();
    undo = null;
  };

  const prepare = () => {
    restore();
    window.dispatchEvent(new Event(PRINT_START));
    const source = findSource();
    if (!source) return;

    const root = document.documentElement;
    const { theme } = root.dataset;
    const { title } = document;
    // Paper is white whatever the screen theme is.
    root.dataset.theme = 'light';

    const { sheet, paper } = buildSheet(source);
    document.body.append(sheet);
    const style = document.createElement('style');
    style.textContent = pageRule(sheet, paper);
    document.head.append(style);
    document.body.classList.add('print-ready');
    // The browser offers the document title as the PDF's file name.
    const name = source.isArea ? source.node.dataset.printTitle : textOf(source.node.querySelector('h1') ?? document.createElement('i'));
    if (name) document.title = [name, source.node.dataset.printSubtitle].filter(Boolean).join(' - ');

    undo = () => {
      sheet.remove();
      style.remove();
      document.body.classList.remove('print-ready');
      document.title = title;
      if (theme) root.dataset.theme = theme;
      else delete root.dataset.theme;
    };
  };

  const finish = () => {
    restore();
    window.dispatchEvent(new Event(PRINT_DONE));
  };

  window.addEventListener('beforeprint', prepare);
  window.addEventListener('afterprint', finish);
  return () => {
    window.removeEventListener('beforeprint', prepare);
    window.removeEventListener('afterprint', finish);
    restore();
  };
}
