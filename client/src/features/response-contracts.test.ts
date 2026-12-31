import type {
  AssetListResponse,
  Pagination,
  UnitListResponse,
  UserListResponse,
} from '@apartcheck/contracts'
import { QueryClient } from '@tanstack/react-query'
import { expect, it } from 'vitest'
import { assetQuery } from './assets/asset-api'
import { societyQuery } from './society/society-api'
import { unitListQuery, unitQuery } from './units/unit-api'

const client = new QueryClient()
const society = {
  id: 's1',
  name: 'Name',
  address: 'Address',
  singletonKey: 'key',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

it('binds each cache key to its response envelope', () => {
  client.setQueryData(societyQuery.queryKey, { society })
  expect(client.getQueryData(societyQuery.queryKey)?.society.name).toBe('Name')
})

export function rejectedCacheWrites(flat: Pagination & { items: [] }) {
  // @ts-expect-error 16e889e: a bare Society is not the cached envelope
  client.setQueryData(societyQuery.queryKey, society)
  // @ts-expect-error a bare Unit is not the cached envelope
  client.setQueryData(unitQuery('u1').queryKey, { id: 'u1' })
  // @ts-expect-error a bare Asset is not the cached envelope
  client.setQueryData(assetQuery('a1').queryKey, { id: 'a1' })
  const filters = { page: 1, pageSize: 25, search: '' }
  // @ts-expect-error 82bcd8f: collections are named and nest pagination
  client.setQueryData(unitListQuery(filters).queryKey, flat)
}

export function rejectedCollections(flat: Pagination & { items: [] }) {
  // @ts-expect-error 82bcd8f: flat items is not the Unit collection
  const units: UnitListResponse = flat
  // @ts-expect-error 82bcd8f: flat items is not the Member collection
  const users: UserListResponse = flat
  // @ts-expect-error 82bcd8f: flat items is not the Asset collection
  const assets: AssetListResponse = flat
  return { units, users, assets }
}
