import { create } from 'zustand';

const idle = {
  tutorial: null,
  practice: null,
  status: 'idle', // idle | running | paused | done | failed
  stepIndex: 0,
  caption: '',
  cursor: null, // { x, y }
  pressing: false,
  target: null, // element being shown
  menu: null, // { rect, options, hovered } for the drawn dropdown
  dock: 'bottom', // where the caption bar sits, so it never covers the target
  skipping: false
};

// Playback state only. The script lives in scripts/, the moves in tutorialEngine.js.
export const tutorialStore = create((set, get) => ({
  ...idle,
  runId: 0,

  start: (tutorial) => set({ ...idle, tutorial, practice: tutorial.createPractice(), status: 'running', runId: get().runId + 1 }),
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
