import React, { useContext, useMemo } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';

import { ApiContext } from '../../app/providers/AppProviders.jsx';
import { makeQueryClient } from '../query/queryClient.js';
import { tutorialStore } from './tutorialStore.js';

/**
 * Wraps the pages. While a tutorial plays, they run on the tutorial's sample
 * data with a cache of their own; the user's real data is left as it was.
 */
export function TutorialStage({ children }) {
  const api = useContext(ApiContext);
  const practice = tutorialStore((s) => s.practice);
  const runId = tutorialStore((s) => s.runId);
  const stage = useMemo(
    () => (practice ? { api: { ...api, http: practice }, queryClient: makeQueryClient() } : null),
    [api, practice]
  );

  if (!stage) return children;
  // The key remounts the pages, because a mounted query keeps the client it started with.
  return (
    <ApiContext.Provider key={runId} value={stage.api}>
      <QueryClientProvider client={stage.queryClient}>{children}</QueryClientProvider>
    </ApiContext.Provider>
  );
}
