export type Pagination = {
  page: number
  pageSize: number
  total: number
  pages: number
}

export type Society = {
  id: string
  name: string
  address: string
  singletonKey: string
  createdAt: string
  updatedAt: string
}
export type SocietyResponse = { society: Society }

export type Unit = {
  id: string
  societyId: string
  building: string
  floor: string
  unitNumber: string
  archivedAt: string | null
  createdAt: string
  updatedAt: string
}
export type UnitResponse = { unit: Unit }
export type UnitListResponse = { units: Unit[]; pagination: Pagination }

export type User = {
  id: string
  name: string
  email: string
  phone: string
  role: 'admin' | 'resident' | 'technician'
  societyId: string
  unitId: string | null
  mustChangePassword: boolean
  active: boolean
  createdAt: string
  updatedAt: string
}
export type UserResponse = { user: User }
export type UserListResponse = { users: User[]; pagination: Pagination }
export type TemporaryCredentialResponse = {
  user: User
  temporaryPassword: string
}

export type AssetCategory = 'lift' | 'plumbing' | 'electrical'
export type Asset = {
  id: string
  societyId: string
  assetCode: string
  name: string
  category: AssetCategory
  locationDescription: string
  installDate: string | null
  archivedAt: string | null
  createdAt: string
  updatedAt: string
}
export type AssetResponse = { asset: Asset }
export type AssetListResponse = { assets: Asset[]; pagination: Pagination }
