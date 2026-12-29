import { Suspense, lazy } from 'react';
import { RouterProvider } from 'react-router-dom';
import { router } from './app/routes/index.jsx';
import { TutorialStage } from './shared/tutorials/TutorialStage.jsx';
import { tutorialStore } from './shared/tutorials/tutorialStore.js';

const TutorialPlayer = lazy(() => import('./shared/tutorials/TutorialPlayer.jsx').then((file) => ({ default: file.TutorialPlayer })));

// A page reloaded halfway through a tutorial needs the player to lead it off the sample record.
const isPracticePage = /\/practice-/.test(window.location.pathname);

export function App() {
  const isPlaying = tutorialStore((state) => Boolean(state.tutorial));
  return (
    <>
      <TutorialStage>
        <RouterProvider router={router} />
      </TutorialStage>
      {isPlaying || isPracticePage ? <Suspense fallback={null}><TutorialPlayer router={router} /></Suspense> : null}
    </>
  );
}
