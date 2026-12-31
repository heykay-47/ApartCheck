import { useEffect, useState } from 'react'
import { ActionButton } from '../../components/ActionButton'
import { Feedback } from '../../components/Feedback'
import { FormField } from '../../components/FormField'
import { useAction } from '../../components/use-action'
import { useUpdatePhotoRequirement } from './ticket-api'

const photoCounts = [0, 1, 2, 3, 4, 5]

export function PhotoRequirementControl({
  ticketId,
  requiredPhotoCount,
}: {
  ticketId: string
  requiredPhotoCount: number
}) {
  const [count, setCount] = useState(requiredPhotoCount)
  const [success, setSuccess] = useState('')
  const update = useAction(useUpdatePhotoRequirement(ticketId))

  useEffect(() => setCount(requiredPhotoCount), [requiredPhotoCount])

  function submit() {
    setSuccess('')
    update.run(
      { requiredPhotoCount: count },
      {
        onSuccess: () => setSuccess('Photo requirement saved.'),
      },
    )
  }

  return (
    <div className="photo-requirement-control">
      <h3>Photo requirement</h3>
      <FormField
        label="Required photos"
        error={update.fieldError('requiredPhotoCount')}
      >
        {(id) => (
          <select
            id={id}
            value={count}
            onChange={(event) => setCount(Number(event.target.value))}
          >
            {photoCounts.map((value) => (
              <option key={value} value={value}>
                {value === 0
                  ? 'No photo required'
                  : `${value} photo${value === 1 ? '' : 's'}`}
              </option>
            ))}
          </select>
        )}
      </FormField>
      <Feedback message={success} tone="success" />
      <ActionButton
        action={update}
        label="Save photo requirement"
        pendingLabel="Saving photo requirement…"
        onActivate={submit}
      />
    </div>
  )
}
