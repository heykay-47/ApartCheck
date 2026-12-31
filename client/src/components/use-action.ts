import { useRef } from 'react'
import type { UseMutationResult } from '@tanstack/react-query'
import { ApiError } from '../app/api'

export type Action<TInput, TResult = unknown> = {
  /** Sends the mutation, or does nothing while an earlier send is in flight. */
  run: (
    input: TInput,
    options?: {
      onSuccess?: (result: TResult) => void
      onError?: (error: Error) => void
    },
  ) => void
  /** Forgets a settled outcome. A send in flight keeps its lock and outcome. */
  clear: () => void
  /** The input of the latest send. */
  input: TInput | undefined
  isPending: boolean
  error: Error | null
  fieldError: (field: string) => string | undefined
}

/** The only way a component sends a mutation. Pass the result to ActionButton. */
export function useAction<TResult, TInput>(
  mutation: UseMutationResult<TResult, Error, TInput>,
): Action<TInput, TResult> {
  // React disables the button a render too late to stop a same-tick repeat.
  const inFlight = useRef(false)
  const { error } = mutation
  return {
    run(input, options) {
      if (inFlight.current) return
      inFlight.current = true
      mutation.mutate(input, {
        onSuccess: (result) => {
          inFlight.current = false
          options?.onSuccess?.(result)
        },
        onError: (failure) => {
          inFlight.current = false
          options?.onError?.(failure)
        },
      })
    },
    clear() {
      if (!inFlight.current) mutation.reset()
    },
    input: mutation.variables,
    isPending: mutation.isPending,
    error,
    fieldError: (field) =>
      error instanceof ApiError ? error.fieldErrors[field]?.[0] : undefined,
  }
}
