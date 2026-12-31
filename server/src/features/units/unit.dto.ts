import type { Unit as UnitDto } from '@apartcheck/contracts'
import type { HydratedDocument } from 'mongoose'
import type { Unit } from './unit.model.js'

export function toUnitDto(unit: HydratedDocument<Unit>): UnitDto {
  return {
    id: unit.id,
    societyId: unit.societyId.toString(),
    building: unit.building,
    floor: unit.floor,
    unitNumber: unit.unitNumber,
    archivedAt: unit.archivedAt?.toISOString() ?? null,
    createdAt: unit.createdAt.toISOString(),
    updatedAt: unit.updatedAt.toISOString(),
  }
}
