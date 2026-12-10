import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Feedback } from '../../components/Feedback'
import { AssetForm } from './AssetForm'
import type { Asset } from './asset-api'

export function AssetCreatePage() {
  const [created, setCreated] = useState<Asset | null>(null)
  const [formKey, setFormKey] = useState(0)
  return (
    <section className="page">
      <p className="eyebrow">ASSET REGISTRY / NEW</p>
      <h1>Register an asset.</h1>
      <p className="lede">
        Record its name, category, and location. ApartCheck issues the asset
        code and QR label.
      </p>
      {created ? (
        <div className="unit-created">
          <Feedback
            message={`${created.name} created as ${created.assetCode}.`}
            tone="success"
          />
          <div className="dialog-actions">
            <Link className="primary-button" to={`/assets/${created.id}`}>
              Open asset record
            </Link>
            <button
              className="text-button"
              type="button"
              onClick={() => {
                setCreated(null)
                setFormKey((key) => key + 1)
              }}
            >
              Create another asset
            </button>
          </div>
        </div>
      ) : (
        <AssetForm key={formKey} onSaved={setCreated} />
      )}
    </section>
  )
}
