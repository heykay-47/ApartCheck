import type { Asset as AssetDto } from '@apartcheck/contracts'
import type { HydratedDocument } from 'mongoose'
import type { Asset } from './asset.model.js'

export function toAssetDto(asset: HydratedDocument<Asset>): AssetDto {
  return {
    id: asset.id,
    societyId: asset.societyId.toString(),
    assetCode: asset.assetCode,
    name: asset.name,
    category: asset.category,
    locationDescription: asset.locationDescription,
    installDate: asset.installDate?.toISOString() ?? null,
    archivedAt: asset.archivedAt?.toISOString() ?? null,
    createdAt: asset.createdAt.toISOString(),
    updatedAt: asset.updatedAt.toISOString(),
  }
}
