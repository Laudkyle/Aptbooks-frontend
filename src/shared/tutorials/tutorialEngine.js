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

/* ---- Finding things on the page the way a person would: by what they say ---- */

export const field = (label, line = 0) => () =>
  [...document.querySelectorAll('main [data-field-key]')].filter((el) => el.dataset.fieldKey === label)[line];

export const button = (text) => () =>
  [...document.querySelectorAll('main button')].find((el) => el.textContent.trim() === text);

export const sideLink = (href) => () => document.querySelector(`aside a[href="${href}"]`);

/** The block around a piece of text, e.g. a summary row. */
export const textRow = (text) => () =>
  [...document.querySelectorAll('main span')].find((el) => el.textContent.trim() === text)?.parentElement;

export const heading = (text) => () =>
  [...document.querySelectorAll('main h1')].find((el) => el.textContent.trim() === text);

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
    set({ pressing: true });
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
      await show(await waitFor(find));
    },

    async click({ find }) {
      const element = await waitFor(find);
      await show(element);
      await press();
      element.click();
    },

    async type({ find, value }) {
      const element = await waitFor(find);
      await show(element);
      await press();
      element.focus({ preventScroll: true });
      const text = String(value);
      for (let length = 1; length <= text.length; length += 1) {
        setNativeValue(element, text.slice(0, length), 'input');
        await wait(prefersReducedMotion() ? 0 : 45 + Math.random() * 55);
      }
    },

    // Browsers do not let a page open a native dropdown, so the list is drawn
    // over the real one and the choice is then made on the real one.
    async choose({ find, value }) {
      const element = await waitFor(find, (select) => [...select.options].some((option) => option.value === value));
      await show(element);
      await press();
      element.focus({ preventScroll: true });
      const options = [...element.options].map((option) => ({ value: option.value, label: option.textContent }));
      set({ menu: { rect: element.getBoundingClientRect(), options, hovered: null } });
      await wait(450);
      const row = document.querySelector(`[data-tutorial-option="${CSS.escape(value)}"]`);
      if (row) {
        row.scrollIntoView({ block: 'nearest' });
        await moveTo(() => {
          const now = row.getBoundingClientRect();
          return { x: now.left + Math.min(now.width / 2, 120), y: now.top + now.height / 2 };
        });
        set({ menu: { ...tutorialStore.getState().menu, hovered: value } });
        await wait(300);
        await press();
      }
      set({ menu: null });
      setNativeValue(element, value, 'change');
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
        await actions[step.do](step);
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
