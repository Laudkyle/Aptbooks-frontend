import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Play } from 'lucide-react';

import { Button } from '../components/ui/Button.jsx';
import { usePermissions } from '../hooks/usePermissions.js';
import { startTutorial } from './startTutorial.js';
import { TUTORIAL_INDEX } from './tutorialIndex.js';

/** "Show me how" in the top bar, on every page that has a tutorial. */
export default function PageTutorialButton() {
  const { pathname } = useLocation();
  const { can } = usePermissions();
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const tutorials = TUTORIAL_INDEX.filter((tutorial) => tutorial.page === pathname && tutorial.permissions.every(can));

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const close = (event) => { if (event.key === 'Escape' || !box.current?.contains(event.target)) setOpen(false); };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', close); };
  }, [open]);

  if (!tutorials.length) return null;
  const only = tutorials.length === 1;
  return (
    <div ref={box} className="relative">
      <Button size="sm" variant="outline" leftIcon={Play} aria-expanded={only ? undefined : open} onClick={() => (only ? startTutorial(tutorials[0].id, can) : setOpen(!open))}>
        Show me how
      </Button>
      {open ? (
        <div className="absolute right-0 top-full z-50 mt-2 w-72 rounded-xl border border-border-subtle bg-white p-1 shadow-lift">
          {tutorials.map((tutorial) => (
            <button key={tutorial.id} type="button" onClick={() => startTutorial(tutorial.id, can)} className="block w-full rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50">
              {tutorial.title}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
