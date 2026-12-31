import type { Society as SocietyDto } from '@apartcheck/contracts'
import type { HydratedDocument } from 'mongoose'
import type { Society } from './society.model.js'

export function toSocietyDto(society: HydratedDocument<Society>): SocietyDto {
  return {
    id: society.id,
    name: society.name,
    address: society.address,
    singletonKey: society.singletonKey,
    createdAt: society.createdAt.toISOString(),
    updatedAt: society.updatedAt.toISOString(),
  }
}
