import type { AssetListResponse, AssetResponse } from '@apartcheck/contracts'
import type { RequestHandler } from 'express'
import type { JsonHandler } from '../../http/json-handler.js'
import { toAssetDto } from './asset.dto.js'
import {
  assetCreateSchema,
  assetListSchema,
  assetUpdateSchema,
} from './asset.schema.js'
import { AssetService } from './asset.service.js'

function id(request: Parameters<RequestHandler>[0]): string {
  return typeof request.params.id === 'string' ? request.params.id : ''
}

export const listAssets: JsonHandler<AssetListResponse> = async (
  request,
  response,
  next,
) => {
  try {
    const { assets, pagination } = await AssetService.list(
      request.actor.societyId,
      assetListSchema.parse(request.query),
    )
    response.json({ assets: assets.map(toAssetDto), pagination })
  } catch (error) {
    next(error)
  }
}

export const createAsset: JsonHandler<AssetResponse> = async (
  request,
  response,
  next,
) => {
  try {
    response.status(201).json({
      asset: toAssetDto(
        await AssetService.create(
          request.actor.societyId,
          assetCreateSchema.parse(request.body),
        ),
      ),
    })
  } catch (error) {
    next(error)
  }
}

export const getAsset: JsonHandler<AssetResponse> = async (
  request,
  response,
  next,
) => {
  try {
    response.json({
      asset: toAssetDto(
        await AssetService.get(request.actor.societyId, id(request)),
      ),
    })
  } catch (error) {
    next(error)
  }
}

export const updateAsset: JsonHandler<AssetResponse> = async (
  request,
  response,
  next,
) => {
  try {
    response.json({
      asset: toAssetDto(
        await AssetService.update(
          request.actor.societyId,
          id(request),
          assetUpdateSchema.parse(request.body),
        ),
      ),
    })
  } catch (error) {
    next(error)
  }
}

export const archiveAsset: RequestHandler = async (request, response, next) => {
  try {
    await AssetService.archive(request.actor.societyId, id(request))
    response.status(204).send()
  } catch (error) {
    next(error)
  }
}

export const downloadQr: RequestHandler = async (request, response, next) => {
  try {
    const { asset, svg } = await AssetService.qr(
      request.actor.societyId,
      id(request),
    )
    response
      .type('image/svg+xml')
      .set(
        'Content-Disposition',
        `attachment; filename="${asset.assetCode}.svg"`,
      )
      .send(svg)
  } catch (error) {
    next(error)
  }
}

export const scanAsset: JsonHandler<AssetResponse> = async (
  request,
  response,
  next,
) => {
  try {
    const token =
      typeof request.params.token === 'string' ? request.params.token : ''
    response.json({
      asset: toAssetDto(
        await AssetService.scan(request.actor.societyId, token),
      ),
    })
  } catch (error) {
    next(error)
  }
}
