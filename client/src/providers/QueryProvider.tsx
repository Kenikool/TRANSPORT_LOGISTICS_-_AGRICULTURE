import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
// Uncomment the line below to enable React Query DevTools for debugging
// import { ReactQueryDevtools } from '@tanstack/react-query-devtools';

// Create a client with conservative settings to prevent infinite loading
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes - longer stale time
      gcTime: 10 * 60 * 1000, // 10 minutes cache time (formerly cacheTime)
      retry: (failureCount, error: any) => {
        // Don't retry on 401/403 errors (authentication issues)
        if (error?.status === 401 || error?.status === 403) {
          return false;
        }
        // Retry only once for other errors to prevent infinite loops
        return failureCount < 1;
      },
      retryDelay: 2000, // Fixed delay instead of exponential backoff
      refetchOnWindowFocus: false, // Disable refetch on window focus
      refetchOnReconnect: false, // Disable refetch on reconnect to prevent loops
      refetchInterval: false, // Disable automatic refetching
      refetchIntervalInBackground: false, // Disable background refetching
    },
    mutations: {
      retry: 1, // Retry mutations once
      retryDelay: 1000,
    },
  },
});

interface QueryProviderProps {
  children: React.ReactNode;
}

export const QueryProvider: React.FC<QueryProviderProps> = ({ children }) => {
  return (
    <QueryClientProvider client={queryClient}>
      {children}
      {/* Uncomment the line below to enable React Query DevTools for debugging */}
      {/* <ReactQueryDevtools initialIsOpen={false} /> */}
    </QueryClientProvider>
  );
};

export default QueryProvider;