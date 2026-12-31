import type { SocietyResponse } from '@apartcheck/contracts'
import {
  queryOptions,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'
import { api } from '../../app/api'
import { useRead } from '../../components/use-read'

export const societyQuery = queryOptions({
  queryKey: ['society'],
  queryFn: () => api<SocietyResponse>('/api/society'),
})

export function useSociety() {
  return useRead({
    ...societyQuery,
    select: (response) => response.society,
  })
}

export function useUpdateSociety() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (input: Pick<SocietyResponse['society'], 'name' | 'address'>) =>
      api<SocietyResponse>('/api/society', {
        method: 'PATCH',
        body: JSON.stringify(input),
      }),
    onSuccess: (response) =>
      client.setQueryData(societyQuery.queryKey, response),
  })
}
