import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Play } from 'lucide-react';

import { Button } from '../components/ui/Button.jsx';
import { usePermissions } from '../hooks/usePermissions.js';
import { tutorialStore } from './tutorialStore.js';
import { tutorialsForPage } from './tutorials.js';

/** "Show me how" in the top bar, on every page that has a tutorial. */
export default function PageTutorialButton() {
  const { pathname } = useLocation();
  const { can } = usePermissions();
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const tutorials = tutorialsForPage(pathname).filter((tutorial) => tutorial.permissions.every(can));

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const close = (event) => { if (event.key === 'Escape' || !box.current?.contains(event.target)) setOpen(false); };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', close); };
  }, [open]);

  if (!tutorials.length) return null;
  const { start } = tutorialStore.getState();
  const only = tutorials.length === 1;
  return (
    <div ref={box} className="relative">
      <Button size="sm" variant="outline" leftIcon={Play} aria-expanded={only ? undefined : open} onClick={() => (only ? start(tutorials[0], can) : setOpen(!open))}>
        Show me how
      </Button>
      {open ? (
        <div className="absolute right-0 top-full z-50 mt-2 w-72 rounded-xl border border-border-subtle bg-white p-1 shadow-lift">
          {tutorials.map((tutorial) => (
            <button key={tutorial.id} type="button" onClick={() => start(tutorial, can)} className="block w-full rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50">
              {tutorial.title}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
