import { useEffect } from 'react'
import { useProtectedImage } from '../../app/use-protected-image'
import { fetchAssetQr, assetCategories, type Asset } from './asset-api'
import './asset-print.css'

export function AssetIdentityPlate({
  asset,
  allowQr = false,
  titleLevel: Title = 'h2',
}: {
  asset: Asset
  allowQr?: boolean
  /** h1 when the plate is the page's subject; h2 under another page title. */
  titleLevel?: 'h1' | 'h2'
}) {
  const { image: qr, load, release } = useProtectedImage()
  useEffect(() => {
    if (!allowQr) return
    void load((signal) => fetchAssetQr(asset.id, signal))
    return release
  }, [allowQr, asset.id, load, release])
  const category =
    assetCategories.find((item) => item.value === asset.category)?.label ??
    asset.category
  return (
    <article
      className="identity-plate"
      data-testid="identity-plate"
      data-asset-code={asset.assetCode}
    >
      <div className="plate-copy">
        <p className="eyebrow">ASSET IDENTITY / {category}</p>
        <p className="asset-code">{asset.assetCode}</p>
        <Title>{asset.name}</Title>
        <dl>
          <div>
            <dt>Location</dt>
            <dd>{asset.locationDescription}</dd>
          </div>
          <div>
            <dt>Install date</dt>
            <dd>
              {asset.installDate
                ? new Intl.DateTimeFormat('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    timeZone: 'UTC',
                  }).format(new Date(asset.installDate))
                : 'Not recorded'}
            </dd>
          </div>
          <div>
            <dt>State</dt>
            <dd>{asset.archivedAt ? 'Archived' : 'Active'}</dd>
          </div>
        </dl>
      </div>
      <div className="plate-qr">
        {qr.status === 'ready' ? (
          <>
            <img src={qr.url} alt={`QR code for ${asset.assetCode}`} />
            <a href={qr.url} download={`${asset.assetCode}.svg`}>
              Download QR
            </a>
          </>
        ) : (
          <span aria-label="QR code loading">QR loading</span>
        )}
      </div>
    </article>
  )
}
