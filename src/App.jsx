import { RouterProvider } from 'react-router-dom';
import { router } from './app/routes/index.jsx';
import { TutorialPlayer } from './shared/tutorials/TutorialPlayer.jsx';
import { TutorialStage } from './shared/tutorials/TutorialStage.jsx';

export function App() {
  return (
    <>
      <TutorialStage>
        <RouterProvider router={router} />
      </TutorialStage>
      <TutorialPlayer router={router} />
    </>
  );
}
