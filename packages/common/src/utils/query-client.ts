import { matchQuery, type Mutation, MutationCache, QueryClient } from '@tanstack/react-query'

type QueryClientOptions = {
  /** mutation 시작 시 관련 쿼리를 reset·cancel한다. */
  resetOnMutate?: boolean
  /** mutation 성공 시 reset 전에 invalidate도 한다. */
  invalidateOnSuccess?: boolean
}

// mutation.meta.invalidates에 든 쿼리만, 없으면 모든 쿼리를 대상으로 한다.
const isInvalidatedBy = (mutation: Mutation<unknown, unknown, unknown, unknown>) => ({
  predicate: (query: Parameters<typeof matchQuery>[1]) => mutation.meta?.invalidates?.some((queryKey) => matchQuery({ queryKey }, query)) ?? true,
})

export const createQueryClient = ({ resetOnMutate = false, invalidateOnSuccess = false }: QueryClientOptions = {}) => {
  const queryClient: QueryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000,
        gcTime: 5 * 60 * 1000,
        retry: 1,
      },
    },
    mutationCache: new MutationCache({
      onMutate: resetOnMutate
        ? (_variables, mutation) => {
            void queryClient.resetQueries(isInvalidatedBy(mutation))
            void queryClient.cancelQueries(isInvalidatedBy(mutation))
          }
        : undefined,
      onSuccess: (_data, _variables, _context, mutation) => {
        if (invalidateOnSuccess) void queryClient.invalidateQueries(isInvalidatedBy(mutation))
        void queryClient.resetQueries(isInvalidatedBy(mutation))
      },
    }),
  })
  return queryClient
}
