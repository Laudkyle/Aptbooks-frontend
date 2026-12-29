import { create } from 'zustand';

const idle = {
  tutorial: null,
  practice: null,
  status: 'idle', // idle | running | paused | done | failed
  stepIndex: 0,
  caption: '',
  cursor: null, // { x, y }
  pressing: false,
  pressedAt: 0, // when the drawn cursor last clicked
  target: null, // element being shown
  menu: null, // { rect, options, hovered } for the drawn dropdown
  dock: 'bottom', // where the caption bar sits, so it never covers the target
  skipping: false
};

// Playback state only. The script lives in scripts/, the moves in tutorialEngine.js.
export const tutorialStore = create((set, get) => ({
  ...idle,
  runId: 0,

  /** `can` says what the user's role allows. The tutorial ends before the first step that it does not. */
  start: (tutorial, can = () => true) => {
    const barred = tutorial.steps.findIndex((step) => step.needs && !can(step.needs));
    const steps = barred < 0 ? tutorial.steps : tutorial.steps.slice(0, barred);
    set({ ...idle, tutorial: { ...tutorial, steps }, practice: tutorial.createPractice(), status: 'running', runId: get().runId + 1 });
  },
  stop: () => set({ ...idle }),
  togglePause: () => {
    const { status } = get();
    if (status === 'running') set({ status: 'paused' });
    else if (status === 'paused') set({ status: 'running' });
  },
  skipStep: () => {
    if (['running', 'paused'].includes(get().status)) set({ skipping: true, status: 'running' });
  }
}));
