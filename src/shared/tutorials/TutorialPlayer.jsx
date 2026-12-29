import React, { useCallback, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Pause, Play, RotateCcw, SkipForward, X } from 'lucide-react';

import { ROUTES } from '../../app/constants/routes.js';
import { authStore } from '../../app/store/auth.store.js';
import { playTutorial } from './tutorialEngine.js';
import { tutorialStore } from './tutorialStore.js';
import './tutorial.css';

const isPlaying = (status) => status === 'running' || status === 'paused';

/** Frames the element being shown and follows it when the page moves. */
function Spotlight() {
  const target = tutorialStore((s) => s.target);
  const ref = useRef(null);
  useEffect(() => {
    if (!target) return undefined;
    let frame;
    const follow = () => {
      const rect = target.getBoundingClientRect();
      const box = ref.current;
      if (box) {
        box.style.display = target.isConnected && rect.width ? 'block' : 'none';
        box.style.transform = `translate(${rect.left - 6}px, ${rect.top - 6}px)`;
        box.style.width = `${rect.width + 12}px`;
        box.style.height = `${rect.height + 12}px`;
      }
      frame = requestAnimationFrame(follow);
    };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return target ? <div ref={ref} className="tutorial-spotlight" /> : null;
}

function DrawnMenu() {
  const menu = tutorialStore((s) => s.menu);
  if (!menu) return null;
  const { rect, options, hovered } = menu;
  const opensUp = rect.bottom + 260 > window.innerHeight && rect.top > 260;
  const place = opensUp ? { bottom: window.innerHeight - rect.top + 4 } : { top: rect.bottom + 4 };
  return (
    <div className="tutorial-menu" style={{ left: rect.left, width: rect.width, ...place }}>
      {options.map((option) => (
        <div key={option.value} data-tutorial-option={option.value} className={option.value === hovered ? 'is-hovered' : undefined}>
          {option.label}
        </div>
      ))}
    </div>
  );
}

function Pointer() {
  const cursor = tutorialStore((s) => s.cursor);
  const pressing = tutorialStore((s) => s.pressing);
  if (!cursor) return null;
  return (
    <div className="tutorial-pointer" style={{ transform: `translate(${cursor.x}px, ${cursor.y}px)` }}>
      {pressing ? <span className="tutorial-ripple" /> : null}
      <svg width="28" height="28" viewBox="0 0 28 28" style={{ transform: pressing ? 'scale(0.88)' : undefined }}>
        <path d="M3 2 L3 22 L8.6 17 L12.2 25 L15.8 23.4 L12.3 15.6 L20 15.2 Z" fill="#111827" stroke="#ffffff" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

function CaptionBar({ onStop }) {
  const { tutorial, stepIndex, caption, status, dock } = tutorialStore();
  const { togglePause, skipStep } = tutorialStore.getState();
  const total = tutorial.steps.length;
  const paused = status === 'paused';
  return (
    <section className={`tutorial-bar is-${dock}`} aria-label={`Tutorial: ${tutorial.title}`}>
      <div className="tutorial-progress"><span style={{ width: `${((stepIndex + 1) / total) * 100}%` }} /></div>
      <div className="tutorial-meta">
        <span>{tutorial.title} · Step {stepIndex + 1} of {total}</span>
        <span className="tutorial-badge">Sample data, nothing is saved</span>
      </div>
      <p aria-live="polite">{caption}</p>
      <div className="tutorial-controls">
        <button type="button" onClick={togglePause}>{paused ? <Play /> : <Pause />}{paused ? 'Resume' : 'Pause'}</button>
        <button type="button" onClick={skipStep}><SkipForward />Skip step</button>
        <button type="button" onClick={onStop}><X />Stop</button>
      </div>
    </section>
  );
}

function EndCard({ onReplay, onLeave }) {
  const { tutorial, status } = tutorialStore();
  const failed = status === 'failed';
  return (
    <div className="tutorial-end">
      <section role="dialog" aria-modal="true" aria-labelledby="tutorial-end-title">
        <h2 id="tutorial-end-title">{failed ? 'The tutorial had to stop' : 'That\'s it!'}</h2>
        <p>{failed ? 'Part of the screen did not load. You can play it again from the start.' : tutorial.doneMessage}</p>
        <p className="tutorial-note">This used sample data. Nothing was added to your books.</p>
        <div className="tutorial-controls">
          {failed ? null : <button type="button" autoFocus className="is-primary" onClick={() => onLeave(tutorial.tryIt.to)}>{tutorial.tryIt.label}</button>}
          <button type="button" autoFocus={failed} onClick={onReplay}><RotateCcw />Play again</button>
          <button type="button" onClick={() => onLeave()}>Close</button>
        </div>
      </section>
    </div>
  );
}

// Some forms go back to their list once they save. That is the tutorial's own
// doing when it follows one of its clicks.
const OWN_BACK_MS = 3000;

const historyIndex = () => window.history.state?.idx ?? 0;

export function TutorialPlayer({ router }) {
  const tutorial = tutorialStore((s) => s.tutorial);
  const status = tutorialStore((s) => s.status);
  const runId = tutorialStore((s) => s.runId);
  const overlay = useRef(null);
  const startIndex = useRef(0);
  const leaving = useRef(false);

  // A page reloaded halfway through would look for a sample record on the server.
  useEffect(() => {
    if (/\/practice-/.test(window.location.pathname)) router.navigate(ROUTES.tutorials, { replace: true });
  }, [router]);

  /** Goes back to the page the tutorial started from, so Back never leads to a sample record. */
  const rewind = useCallback(async () => {
    const steps = historyIndex() - startIndex.current;
    if (steps <= 0) return;
    leaving.current = true;
    await new Promise((resolve) => {
      const timer = setTimeout(resolve, 1000);
      window.addEventListener('popstate', () => { clearTimeout(timer); setTimeout(resolve, 0); }, { once: true });
      window.history.go(-steps);
    });
    leaving.current = false;
  }, []);

  const leave = useCallback(async (to) => {
    tutorialStore.setState({ status: 'leaving', target: null, menu: null });
    await rewind();
    tutorialStore.getState().stop();
    if (to) router.navigate(to);
  }, [rewind, router]);

  const replay = useCallback(async () => {
    const current = tutorialStore.getState().tutorial;
    await rewind();
    tutorialStore.getState().start(current);
  }, [rewind]);

  useEffect(() => {
    if (!tutorial) return undefined;
    startIndex.current = historyIndex();
    const controller = new AbortController();
    void playTutorial(tutorial, controller.signal);

    // The browser's own Back button, or a session that ends, closes the tutorial.
    const onPopState = () => {
      const own = performance.now() - tutorialStore.getState().pressedAt < OWN_BACK_MS && historyIndex() >= startIndex.current;
      if (!leaving.current && !own) tutorialStore.getState().stop();
    };
    const unsubscribe = authStore.subscribe((state) => { if (!state.accessToken) tutorialStore.getState().stop(); });
    window.addEventListener('popstate', onPopState);
    return () => {
      controller.abort();
      unsubscribe();
      window.removeEventListener('popstate', onPopState);
    };
  }, [tutorial, runId]);

  useEffect(() => {
    if (!isPlaying(status)) return undefined;
    // The page is being driven, so the user's keys control the tutorial instead.
    const onKeyDown = (event) => {
      if (!event.isTrusted || event.ctrlKey || event.metaKey || event.altKey || /^F\d+$/.test(event.key)) return;
      const controls = [...(overlay.current?.querySelectorAll('button') ?? [])];
      const focused = controls.indexOf(document.activeElement);
      if (focused >= 0 && [' ', 'Enter'].includes(event.key)) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.key === 'Escape') void leave();
      else if (event.key === ' ') tutorialStore.getState().togglePause();
      else if (event.key === 'Tab') {
        const next = focused < 0 ? 0 : (focused + (event.shiftKey ? controls.length - 1 : 1)) % controls.length;
        controls[next]?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [status, leave]);

  if (!tutorial) return null;
  return createPortal(
    <div ref={overlay} className="tutorial-overlay">
      <Spotlight />
      <DrawnMenu />
      {isPlaying(status) ? <CaptionBar onStop={() => leave()} /> : null}
      {isPlaying(status) ? <Pointer /> : null}
      {status === 'done' || status === 'failed' ? <EndCard onReplay={replay} onLeave={leave} /> : null}
    </div>,
    document.body
  );
}
