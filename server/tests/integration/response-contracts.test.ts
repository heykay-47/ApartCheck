import type {
  AssetListResponse,
  AssetResponse,
  SocietyResponse,
  TemporaryCredentialResponse,
  UnitListResponse,
  UnitResponse,
  UserListResponse,
  UserResponse,
} from '@apartcheck/contracts'
import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { z } from 'zod'
import { createApp } from '../../src/app.js'
import { SocietyService } from '../../src/features/societies/society.service.js'
import { UnitService } from '../../src/features/units/unit.service.js'
import type { JsonHandler } from '../../src/http/json-handler.js'
import {
  createAssetFixture,
  createSocietyFixture,
  createUnitFixture,
  createUserFixture,
} from '../helpers/factories.js'

const id = z.string().regex(/^[a-f0-9]{24}$/)
const timestamp = z.iso.datetime()
const pagination = z.strictObject({
  page: z.number(),
  pageSize: z.number(),
  total: z.number(),
  pages: z.number(),
})

const society = z.strictObject({
  id,
  name: z.string(),
  address: z.string(),
  singletonKey: z.string(),
  createdAt: timestamp,
  updatedAt: timestamp,
})
const unit = z.strictObject({
  id,
  societyId: id,
  building: z.string(),
  floor: z.string(),
  unitNumber: z.string(),
  archivedAt: timestamp.nullable(),
  createdAt: timestamp,
  updatedAt: timestamp,
})
const user = z.strictObject({
  id,
  name: z.string(),
  email: z.string(),
  phone: z.string(),
  role: z.enum(['admin', 'resident', 'technician']),
  societyId: id,
  unitId: id.nullable(),
  mustChangePassword: z.boolean(),
  active: z.boolean(),
  createdAt: timestamp,
  updatedAt: timestamp,
})
const asset = z.strictObject({
  id,
  societyId: id,
  assetCode: z.string(),
  name: z.string(),
  category: z.enum(['lift', 'plumbing', 'electrical']),
  locationDescription: z.string(),
  installDate: timestamp.nullable(),
  archivedAt: timestamp.nullable(),
  createdAt: timestamp,
  updatedAt: timestamp,
})

const societyResponse: z.ZodType<SocietyResponse> = z.strictObject({ society })
const unitResponse: z.ZodType<UnitResponse> = z.strictObject({ unit })
const unitListResponse: z.ZodType<UnitListResponse> = z.strictObject({
  units: z.array(unit).nonempty(),
  pagination,
})
const userResponse: z.ZodType<UserResponse> = z.strictObject({ user })
const userListResponse: z.ZodType<UserListResponse> = z.strictObject({
  users: z.array(user).nonempty(),
  pagination,
})
const credentialResponse: z.ZodType<TemporaryCredentialResponse> =
  z.strictObject({ user, temporaryPassword: z.string() })
const assetResponse: z.ZodType<AssetResponse> = z.strictObject({ asset })
const assetListResponse: z.ZodType<AssetListResponse> = z.strictObject({
  assets: z.array(asset).nonempty(),
  pagination,
})

export const rejectedSociety: JsonHandler<SocietyResponse> = async (
  request,
  response,
) => {
  const society = await SocietyService.getCurrent(request.actor.societyId)
  // @ts-expect-error 8f3efb0: a bare record is not the Society envelope
  response.json(society)
  // @ts-expect-error a Mongoose document is not the Society record
  response.json({ society })
}

export const rejectedUnits: JsonHandler<UnitListResponse> = async (
  request,
  response,
) => {
  const { units, pagination } = await UnitService.list(
    request.actor.societyId,
    { page: 1, pageSize: 25 },
  )
  // @ts-expect-error 82bcd8f: collections are named and nest pagination
  response.json({ items: units, ...pagination })
}

const app = createApp()

async function login(email: string): Promise<string> {
  const response = await request(app)
    .post('/api/auth/login')
    .send({ email, password: 'apartcheck-test-password' })
  expect(response.status).toBe(200)
  return String(response.headers['set-cookie']?.[0]).split(';')[0]!
}

describe('response contracts', () => {
  let societyId: Awaited<ReturnType<typeof createSocietyFixture>>['_id']
  let admin: string

  async function expectContract<T>(
    schema: z.ZodType<T>,
    call: request.Test,
    session = admin,
  ): Promise<T> {
    const response = await call.set('Cookie', session)
    expect(response.status).toBeLessThan(300)
    return schema.parse(response.body)
  }

  beforeEach(async () => {
    societyId = (await createSocietyFixture())._id
    const user = await createUserFixture({
      societyId,
      role: 'admin',
      mustChangePassword: false,
    })
    admin = await login(user.email)
  })

  it('serves the Society envelope', async () => {
    await expectContract(societyResponse, request(app).get('/api/society'))
    const updated = await expectContract(
      societyResponse,
      request(app)
        .patch('/api/society')
        .send({ name: 'Renamed', address: 'Moved' }),
    )
    expect(updated.society).toMatchObject({ name: 'Renamed', address: 'Moved' })
  })

  it('serves the Unit envelopes', async () => {
    const input = { building: 'Tower A', floor: 'G', unitNumber: 'A-1' }
    const created = await expectContract(
      unitResponse,
      request(app).post('/api/units').send(input),
    )
    expect(created.unit).toMatchObject({
      ...input,
      societyId: String(societyId),
    })
    const path = `/api/units/${created.unit.id}`
    expect(await expectContract(unitResponse, request(app).get(path))).toEqual(
      created,
    )
    await expectContract(
      unitResponse,
      request(app)
        .patch(path)
        .send({ ...input, floor: '1' }),
    )
    const list = await expectContract(
      unitListResponse,
      request(app).get('/api/units?page=1&pageSize=1'),
    )
    expect(list.pagination).toEqual({
      page: 1,
      pageSize: 1,
      total: 1,
      pages: 1,
    })

    const residentUnit = await createUnitFixture({ societyId })
    const resident = await createUserFixture({
      societyId,
      role: 'resident',
      unitId: residentUnit._id,
      mustChangePassword: false,
    })
    const mine = await expectContract(
      unitResponse,
      request(app).get('/api/units/me'),
      await login(resident.email),
    )
    expect(mine.unit.id).toBe(residentUnit.id)
  })

  it('serves the Member envelopes', async () => {
    const created = await expectContract(
      credentialResponse,
      request(app).post('/api/users').send({
        name: 'Mira',
        email: 'mira@example.com',
        phone: '+919876543210',
        role: 'technician',
      }),
    )
    const path = `/api/users/${created.user.id}`
    await expectContract(
      userResponse,
      request(app).patch(path).send({ name: 'Mira R' }),
    )
    await expectContract(
      userResponse,
      request(app).patch(`${path}/status`).send({ active: false }),
    )
    await expectContract(
      credentialResponse,
      request(app).post(`${path}/reset-password`),
    )
    const list = await expectContract(
      userListResponse,
      request(app).get('/api/users?page=1&pageSize=1'),
    )
    expect(list.pagination).toEqual({
      page: 1,
      pageSize: 1,
      total: 2,
      pages: 2,
    })
  })

  it('serves the Asset envelopes without the QR token', async () => {
    const input = {
      name: 'Main lift',
      category: 'lift',
      locationDescription: 'Lobby',
      installDate: '2024-02-03T00:00:00.000Z',
    }
    const created = await expectContract(
      assetResponse,
      request(app).post('/api/assets').send(input),
    )
    expect(created.asset).toMatchObject(input)
    const path = `/api/assets/${created.asset.id}`
    expect(await expectContract(assetResponse, request(app).get(path))).toEqual(
      created,
    )
    await expectContract(assetResponse, request(app).patch(path).send(input))
    const list = await expectContract(
      assetListResponse,
      request(app).get('/api/assets?page=1&pageSize=1'),
    )
    expect(list.pagination).toEqual({
      page: 1,
      pageSize: 1,
      total: 1,
      pages: 1,
    })

    const scanned = await createAssetFixture({ societyId })
    const scan = await expectContract(
      assetResponse,
      request(app).get(`/api/scan/${scanned.qrToken}`),
    )
    expect(scan.asset).toMatchObject({ id: scanned.id, installDate: null })
  })
})
