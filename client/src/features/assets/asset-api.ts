import type {
  Asset,
  AssetCategory,
  AssetListResponse,
  AssetResponse,
} from '@apartcheck/contracts'
import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { ApiError, advanceSession, api, sessionRequest } from '../../app/api'

export type { Asset, AssetCategory }
export type AssetFilters = {
  page: number
  pageSize: number
  search: string
  category: AssetCategory | ''
}
export type AssetInput = {
  name: string
  category: AssetCategory
  locationDescription: string
  installDate?: string
}

export const assetCategories: { value: AssetCategory; label: string }[] = [
  { value: 'lift', label: 'Lift' },
  { value: 'plumbing', label: 'Plumbing' },
  { value: 'electrical', label: 'Electrical' },
]

function paramsFor(filters: AssetFilters) {
  return new URLSearchParams({
    page: String(filters.page),
    pageSize: String(filters.pageSize),
    ...(filters.search ? { search: filters.search } : {}),
    ...(filters.category ? { category: filters.category } : {}),
  })
}

export function assetListQuery(filters: AssetFilters) {
  return queryOptions({
    queryKey: ['assets', filters],
    queryFn: () => api<AssetListResponse>(`/api/assets?${paramsFor(filters)}`),
  })
}

export function useAssets(filters: AssetFilters) {
  return useQuery(assetListQuery(filters))
}

export function assetQuery(id: string) {
  return queryOptions({
    queryKey: ['asset', id],
    queryFn: () => api<AssetResponse>(`/api/assets/${id}`),
  })
}

export function useAsset(id: string) {
  return useQuery({
    ...assetQuery(id),
    enabled: Boolean(id),
    select: (data) => data.asset,
  })
}

export function assetScanQuery(token: string) {
  return queryOptions({
    queryKey: ['asset-scan', token],
    queryFn: () => api<AssetResponse>(`/api/scan/${token}`),
  })
}

export function useScanAsset(token: string) {
  return useQuery({
    ...assetScanQuery(token),
    enabled: Boolean(token),
    retry: false,
    select: (data) => data.asset,
  })
}

export function useCreateAsset() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (input: AssetInput) =>
      api<AssetResponse>('/api/assets', {
        method: 'POST',
        body: JSON.stringify(serverInput(input)),
      }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['assets'] }),
  })
}

function serverInput(input: AssetInput): AssetInput {
  return input.installDate
    ? { ...input, installDate: `${input.installDate}T00:00:00.000Z` }
    : input
}

export function useUpdateAsset(id: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (input: AssetInput) =>
      api<AssetResponse>(`/api/assets/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(serverInput(input)),
      }),
    onSuccess: (data) => {
      client.setQueryData(assetQuery(id).queryKey, data)
      return client.invalidateQueries({ queryKey: ['assets'] })
    },
  })
}
export function useArchiveAsset() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      api<void>(`/api/assets/${id}`, { method: 'DELETE' }),
    onSuccess: (_, id) => {
      client.removeQueries({ queryKey: assetQuery(id).queryKey })
      return client.invalidateQueries({ queryKey: ['assets'] })
    },
  })
}
export async function fetchAssetQr(id: string) {
  return sessionRequest(`/api/assets/${id}/qr.svg`, {}, async (response) => {
    if (!response.ok) {
      if (response.status === 401) await advanceSession()
      throw new ApiError(
        response.status,
        response.status === 401 ? 'UNAUTHENTICATED' : 'REQUEST_FAILED',
        'QR image unavailable.',
      )
    }
    return URL.createObjectURL(await response.blob())
  })
}
