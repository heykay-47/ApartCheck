import type { UnitListResponse, UnitResponse } from '@apartcheck/contracts'
import type { RequestHandler } from 'express'
import type { JsonHandler } from '../../http/json-handler.js'
import { toUnitDto } from './unit.dto.js'
import {
  unitCreateSchema,
  unitListSchema,
  unitUpdateSchema,
} from './unit.schema.js'
import { UnitService } from './unit.service.js'

function unitId(request: Parameters<RequestHandler>[0]): string {
  const value = request.params.id
  return typeof value === 'string' ? value : ''
}

export const listUnits: JsonHandler<UnitListResponse> = async (
  request,
  response,
  next,
) => {
  try {
    const { units, pagination } = await UnitService.list(
      request.actor.societyId,
      unitListSchema.parse(request.query),
    )
    response.json({ units: units.map(toUnitDto), pagination })
  } catch (error) {
    next(error)
  }
}

export const getMyUnit: JsonHandler<UnitResponse> = async (
  request,
  response,
  next,
) => {
  try {
    response.json({
      unit: toUnitDto(await UnitService.getMyUnit(request.actor)),
    })
  } catch (error) {
    next(error)
  }
}

export const createUnit: JsonHandler<UnitResponse> = async (
  request,
  response,
  next,
) => {
  try {
    const unit = await UnitService.create(
      request.actor.societyId,
      unitCreateSchema.parse(request.body),
    )
    response.status(201).json({ unit: toUnitDto(unit) })
  } catch (error) {
    next(error)
  }
}

export const getUnit: JsonHandler<UnitResponse> = async (
  request,
  response,
  next,
) => {
  try {
    response.json({
      unit: toUnitDto(
        await UnitService.get(request.actor.societyId, unitId(request)),
      ),
    })
  } catch (error) {
    next(error)
  }
}

export const updateUnit: JsonHandler<UnitResponse> = async (
  request,
  response,
  next,
) => {
  try {
    response.json({
      unit: toUnitDto(
        await UnitService.update(
          request.actor.societyId,
          unitId(request),
          unitUpdateSchema.parse(request.body),
        ),
      ),
    })
  } catch (error) {
    next(error)
  }
}

export const archiveUnit: RequestHandler = async (request, response, next) => {
  try {
    await UnitService.archive(request.actor.societyId, unitId(request))
    response.status(204).send()
  } catch (error) {
    next(error)
  }
}
