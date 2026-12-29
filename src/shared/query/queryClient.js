import { MutationCache, QueryClient } from '@tanstack/react-query';

export function makeQueryClient() {
  const client = new QueryClient({
    // After anything is saved, a page opened next must not show the list as it was before.
    mutationCache: new MutationCache({
      onSuccess: () => { client.invalidateQueries({ refetchType: 'none' }); }
    }),
    defaultOptions: {
      queries: {
        retry: (failureCount, error) => {
          const status = error?.status ?? error?.response?.status;
          if (status && status >= 400 && status < 500) return false;
          return failureCount < 2;
        },
        refetchOnWindowFocus: false,
        staleTime: 15_000
      }
    }
  });
  return client;
}
