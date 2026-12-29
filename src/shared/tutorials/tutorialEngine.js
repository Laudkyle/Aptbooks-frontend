import { clientLogger } from '../utils/clientLogger.js';
import { tutorialStore } from './tutorialStore.js';

const TARGET_TIMEOUT_MS = 15_000;
const TICK_MS = 30;
const BAR_SPACE_PX = 230;

class TutorialStopped extends Error {}

const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const isVisible = (element) => {
  const rect = element.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
};

/* ---- Finding things on the page the way a person would: by what they say ----
 * A finder is called with the part of the page to look in. It keeps its kind and
 * text so a test can check that the screens still say the same thing.
 */

const clean = (text) => String(text ?? '').replace(/\s+/g, ' ').replace(/\s*\*$/, '').trim();
const CONTROLS = 'input, select, textarea';

/** The open window if there is one, otherwise the page. */
const screenRoot = () =>
  [...document.querySelectorAll('[role="dialog"]')].filter((el) => !el.closest('.tutorial-overlay') && isVisible(el)).at(-1)
  ?? document.querySelector('main')
  ?? document.body;

const finder = (kind, text, search) =>
  Object.assign((root = screenRoot()) => search(root), { kind, text });

const all = (root, selector) => [...root.querySelectorAll(selector)].filter(isVisible);

/** The box a label belongs to: linked, wrapped around, or the next one after it. */
function controlOf(label) {
  const linked = label.control ?? label.querySelector(CONTROLS);
  if (linked) return linked;
  for (let box = label.parentElement, up = 0; box && up < 2; box = box.parentElement, up += 1) {
    const next = [...box.querySelectorAll(CONTROLS)]
      .find((el) => label.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING);
    if (next) return next;
  }
  return null;
}

const labelText = (label) => {
  const copy = label.cloneNode(true);
  copy.querySelectorAll(CONTROLS).forEach((el) => el.remove());
  return clean(label.querySelector('span')?.textContent) || clean(copy.textContent);
};

/** A box to fill in, by its label, its aria-label or its placeholder. */
export const field = (text, line = 0) => finder('field', text, (root) => {
  const named = all(root, 'label')
    .filter((label) => labelText(label) === text || clean(label.textContent) === text)
    .map(controlOf);
  const direct = all(root, CONTROLS)
    .filter((el) => [el.dataset.fieldKey, el.getAttribute('aria-label'), el.getAttribute('placeholder')].some((name) => clean(name) === text));
  return [...new Set([...named, ...direct])]
    .filter((el) => el && isVisible(el))
    .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))[line];
});

/** A box inside a table, by its column heading. */
export const cell = (column, line = 0) => finder('field', column, (root) => {
  for (const table of all(root, 'table')) {
    const index = [...table.querySelectorAll('th')].findIndex((th) => clean(th.textContent) === column);
    const control = index < 0 ? null : table.querySelectorAll('tbody tr')[line]?.children[index]?.querySelector(CONTROLS);
    if (control) return control;
  }
  return undefined;
});

const PRESSABLE = 'button, a[href], [role="tab"], [role="button"], [role="menuitem"]';
const pressableText = (el) => [clean(el.textContent), clean(el.getAttribute('aria-label')), clean(el.title)];

export const button = (text) => finder('button', text, (root) =>
  all(root, PRESSABLE).find((el) => pressableText(el).includes(text)));

/** A tab in the page, where the breadcrumb or menu has a link of the same name. */
export const tab = (text) => finder('button', text, (root) =>
  all(root, 'button, [role="tab"]').find((el) => pressableText(el).includes(text)));

/** A button whose text has more in it than the part given, e.g. a product tile. */
export const buttonWith = (text) => finder('sample', text, (root) =>
  all(root, PRESSABLE).find((el) => clean(el.textContent).includes(text)));

export const sideLink = (href) => finder('link', href, () => document.querySelector(`aside a[href="${href}"]`));

/** A link in the page itself, e.g. a workspace tab. */
export const pageLink = (href) => finder('link', href, (root) => all(root, `a[href="${href}"]`)[0]);

/** Something in the bar across the top of the app. */
export const topBar = (text) => finder('button', text, () => {
  const bar = document.querySelector('header');
  return bar ? all(bar, `${PRESSABLE}, ${CONTROLS}`).find((el) => [...pressableText(el), clean(el.placeholder)].includes(text)) : undefined;
});

/** The smallest block that says exactly this. */
export const textOf = (text) => finder('text', text, (root) =>
  all(root, '*').filter((el) => clean(el.textContent) === text).at(-1));

/** The block around a piece of text, e.g. a summary row. */
export const textRow = (text) => finder('text', text, (root) => textOf(text)(root)?.parentElement);

export const heading = (text) => finder('sample', text, (root) =>
  all(root, 'h1').find((el) => clean(el.textContent) === text));

/** A table row that mentions this text. */
export const row = (text) => finder('sample', text, (root) =>
  all(root, 'tr').find((el) => clean(el.textContent).includes(text)));

export const inRow = (text, find) => finder(find.kind, find.text, (root) => {
  const found = row(text)(root);
  return found ? find(found) : undefined;
});

/** Looks inside the section with this title, for pages that repeat a label. */
export const within = (title, find) => Object.assign(finder(find.kind, find.text, (root) => {
  const titles = all(root, 'h1, h2, h3, h4, div, span, legend').filter((el) => clean(el.textContent) === title);
  for (let box = titles.at(-1)?.parentElement; box && root.contains(box); box = box.parentElement) {
    const found = find(box);
    if (found) return found;
  }
  return undefined;
}), { section: title });

/* ---- Changing a React controlled field the way typing does ---- */

function setNativeValue(element, value, eventName) {
  const prototype = {
    SELECT: HTMLSelectElement.prototype,
    TEXTAREA: HTMLTextAreaElement.prototype
  }[element.tagName] ?? HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(prototype, 'value').set.call(element, value);
  element.dispatchEvent(new Event(eventName, { bubbles: true }));
}

function createPlayer(signal) {
  const set = (patch) => {
    if (signal.aborted) throw new TutorialStopped();
    tutorialStore.setState(patch);
  };

  /** Holds while paused or while the browser tab is in the background. */
  const ready = async () => {
    while (!signal.aborted && (tutorialStore.getState().status === 'paused' || document.hidden)) await sleep(TICK_MS);
    if (signal.aborted) throw new TutorialStopped();
  };

  const wait = async (ms) => {
    let left = ms;
    while (left > 0) {
      await ready();
      if (tutorialStore.getState().skipping) return;
      const started = performance.now();
      await sleep(Math.min(TICK_MS, left));
      left -= performance.now() - started;
    }
    await ready();
  };

  const waitFor = async (find, isReady = () => true) => {
    const deadline = performance.now() + TARGET_TIMEOUT_MS;
    while (performance.now() < deadline) {
      await ready();
      const element = find();
      if (element && isVisible(element) && !element.disabled && isReady(element)) return element;
      await sleep(TICK_MS);
    }
    throw new Error('The next part of the screen did not appear.');
  };

  const moveTo = async (getPoint) => {
    const from = tutorialStore.getState().cursor ?? { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const first = getPoint();
    const distance = Math.hypot(first.x - from.x, first.y - from.y);
    const duration = prefersReducedMotion() ? 0 : Math.min(1200, 350 + distance * 0.9);
    let elapsed = 0;
    while (elapsed < duration) {
      await ready();
      if (tutorialStore.getState().skipping) break;
      const started = performance.now();
      await new Promise((resolve) => requestAnimationFrame(resolve));
      elapsed += Math.min(performance.now() - started, 50);
      const t = Math.min(1, elapsed / duration);
      const eased = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
      const to = getPoint();
      // A slight arc reads as a hand rather than a machine.
      const arc = Math.sin(Math.PI * t) * Math.min(24, distance * 0.06);
      set({ cursor: { x: from.x + (to.x - from.x) * eased, y: from.y + (to.y - from.y) * eased - arc } });
    }
    set({ cursor: getPoint() });
  };

  const press = async () => {
    set({ pressing: true, pressedAt: performance.now() });
    await wait(170);
    set({ pressing: false });
    await wait(90);
  };

  /** Scrolls the element into view, frames it and glides the pointer onto it. */
  const show = async (element) => {
    const smooth = !prefersReducedMotion() && !tutorialStore.getState().skipping;
    element.scrollIntoView({ block: 'center', behavior: smooth ? 'smooth' : 'auto' });
    let previous = null;
    for (let still = 0; still < 3;) {
      const { top } = element.getBoundingClientRect();
      still = top === previous ? still + 1 : 0;
      previous = top;
      await sleep(TICK_MS);
    }
    const rect = element.getBoundingClientRect();
    set({ target: element, dock: rect.bottom > window.innerHeight - BAR_SPACE_PX ? 'top' : 'bottom' });
    await moveTo(() => {
      const now = element.getBoundingClientRect();
      return { x: now.left + Math.min(now.width / 2, 160), y: now.top + now.height / 2 };
    });
  };

  const actions = {
    async point({ find }) {
      const element = await waitFor(find);
      await show(element);
      return element;
    },

    async click({ find }) {
      const element = await waitFor(find);
      await show(element);
      await press();
      element.click();
    },

    async type({ find, value, instant }) {
      const element = await waitFor(find);
      await show(element);
      await press();
      element.focus({ preventScroll: true });
      const text = String(value);
      // Dates have no half-typed state, and nobody wants to watch a file being typed.
      if (['date', 'month', 'time'].includes(element.type) || instant) {
        setNativeValue(element, text, 'input');
        return element;
      }
      for (let length = 1; length <= text.length; length += 1) {
        setNativeValue(element, text.slice(0, length), 'input');
        await wait(prefersReducedMotion() ? 0 : 45 + Math.random() * 55);
      }
      return element;
    },

    /** Hands the page a small sample file, since a script cannot open the file window. */
    async upload({ find, value: name }) {
      const element = await waitFor(find);
      await show(element);
      await press();
      const input = element.control ?? element.querySelector('input[type="file"]') ?? element;
      const files = new DataTransfer();
      files.items.add(new File(['Sample file'], name, { type: 'application/pdf' }));
      input.files = files.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    },

    // Browsers do not let a page open a native dropdown, so the list is drawn
    // over the real one and the choice is then made on the real one.
    async choose({ find, value: wanted }) {
      const matching = (select) => [...select.options].find((option) => option.value === wanted || clean(option.textContent) === wanted);
      const element = await waitFor(find, (select) => Boolean(select.options && matching(select)));
      const { value } = matching(element);
      await show(element);
      await press();
      element.focus({ preventScroll: true });
      const options = [...element.options].map((option) => ({ value: option.value, label: option.textContent }));
      set({ menu: { rect: element.getBoundingClientRect(), options, hovered: null } });
      await wait(450);
      const choice = document.querySelector(`[data-tutorial-option="${CSS.escape(value)}"]`);
      if (choice) {
        choice.scrollIntoView({ block: 'nearest' });
        await moveTo(() => {
          const now = choice.getBoundingClientRect();
          return { x: now.left + Math.min(now.width / 2, 120), y: now.top + now.height / 2 };
        });
        set({ menu: { ...tutorialStore.getState().menu, hovered: value } });
        await wait(300);
        await press();
      }
      set({ menu: null });
      setNativeValue(element, value, 'change');
      return element;
    }
  };

  // A page that is about to be replaced can hold a field of the same name as the
  // next page. If the page changed under the hand, do the step again on the new one.
  const act = async (step) => {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const element = await actions[step.do](step);
      if (!element) return;
      await sleep(TICK_MS);
      if (element.isConnected && isVisible(element)) return;
    }
  };

  const readingTime = (caption) => Math.max(1400, caption.length * 42);

  return {
    async play(steps) {
      for (let index = 0; index < steps.length; index += 1) {
        const step = steps[index];
        await ready();
        set({ stepIndex: index, caption: step.caption, skipping: false, menu: null });
        const started = performance.now();
        await wait(500);
        await act(step);
        // Leave the caption up long enough to read, however quick the action was.
        await wait(Math.max(700, readingTime(step.caption) - (performance.now() - started)));
      }
      set({ status: 'done', target: null, skipping: false });
    }
  };
}

/** Plays the active tutorial until it ends, fails or `signal` aborts. */
export async function playTutorial(tutorial, signal) {
  try {
    await createPlayer(signal).play(tutorial.steps);
  } catch (error) {
    if (signal.aborted || error instanceof TutorialStopped) return;
    clientLogger.error('Tutorial stopped early', error);
    tutorialStore.setState({ status: 'failed', target: null, menu: null, skipping: false });
  }
}
