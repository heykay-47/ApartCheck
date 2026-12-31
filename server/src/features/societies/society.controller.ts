import type { SocietyResponse } from '@apartcheck/contracts'
import type { JsonHandler } from '../../http/json-handler.js'
import { toSocietyDto } from './society.dto.js'
import { societyUpdateSchema } from './society.schema.js'
import { SocietyService } from './society.service.js'

export const getCurrentSociety: JsonHandler<SocietyResponse> = async (
  request,
  response,
  next,
) => {
  try {
    response.json({
      society: toSocietyDto(
        await SocietyService.getCurrent(request.actor.societyId),
      ),
    })
  } catch (error) {
    next(error)
  }
}

export const updateCurrentSociety: JsonHandler<SocietyResponse> = async (
  request,
  response,
  next,
) => {
  try {
    const input = societyUpdateSchema.parse(request.body)
    response.json({
      society: toSocietyDto(
        await SocietyService.updateCurrent(request.actor.societyId, input),
      ),
    })
  } catch (error) {
    next(error)
  }
}
