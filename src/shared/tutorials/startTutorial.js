import { tutorialStore } from './tutorialStore.js';

/** Downloads the tutorials, which most visits never need, and plays one. */
export async function startTutorial(id, can) {
  // The player too, so that a tutorial never runs without its Stop button.
  const [{ TUTORIALS }] = await Promise.all([import('./tutorials.js'), import('./TutorialPlayer.jsx')]);
  tutorialStore.getState().start(TUTORIALS.find((tutorial) => tutorial.id === id), can);
}
