import type {
  Unit,
  UnitListResponse,
  UnitResponse,
} from '@apartcheck/contracts'
import {
  queryOptions,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'
import { api } from '../../app/api'
import { useRead } from '../../components/use-read'

export type { Unit }
export type UnitFilters = { page: number; pageSize: number; search: string }

export function unitListQuery(filters: UnitFilters) {
  const params = new URLSearchParams({
    page: String(filters.page),
    pageSize: String(filters.pageSize),
    ...(filters.search ? { search: filters.search } : {}),
  })
  return queryOptions({
    queryKey: ['units', filters],
    queryFn: () => api<UnitListResponse>(`/api/units?${params}`),
  })
}

export function useUnits(filters: UnitFilters, enabled = true) {
  return useRead({ ...unitListQuery(filters), enabled })
}

export function unitQuery(id: string) {
  return queryOptions({
    queryKey: ['unit', id],
    queryFn: () => api<UnitResponse>(`/api/units/${id}`),
  })
}

export function useUnit(id: string) {
  return useRead({
    ...unitQuery(id),
    enabled: Boolean(id),
    select: (response) => response.unit,
  })
}
export function useCreateUnit() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (input: Pick<Unit, 'building' | 'floor' | 'unitNumber'>) =>
      api<UnitResponse>('/api/units', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['units'] }),
  })
}

export function useArchiveUnit() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      api<void>(`/api/units/${id}`, { method: 'DELETE' }),
    onSuccess: (_, id) => {
      client.setQueriesData<UnitListResponse>(
        { queryKey: ['units'] },
        (current) => {
          if (!current) return current
          const units = current.units.filter((unit) => unit.id !== id)
          return {
            ...current,
            units,
            pagination: {
              ...current.pagination,
              total: Math.max(0, current.pagination.total - 1),
            },
          }
        },
      )
      return client.invalidateQueries({ queryKey: ['units'] })
    },
  })
}
