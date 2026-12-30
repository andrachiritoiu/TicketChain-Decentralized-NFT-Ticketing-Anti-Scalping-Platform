import { useEffect, useState } from 'react'
import { getErrorMessage } from '../utils/errors'

interface LoadedData<T> {
  isLoading: boolean
  data?: T
  errorMessage?: string
}

// Runs a slow function and tells the page if it is loading, ready or failed
// load = must come from useCallback, because a new function starts a new loading
export function useLoadedData<T>(load: () => Promise<T>) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<LoadedData<T>>({ isLoading: true })

  useEffect(() => {
    // An old answer is ignored, for example after the user changes the account
    let isCurrent = true
    setResult({ isLoading: true })

    load().then(
      (data) => isCurrent && setResult({ isLoading: false, data }),
      (error) => isCurrent && setResult({ isLoading: false, errorMessage: getErrorMessage(error) }),
    )

    return () => {
      isCurrent = false
    }
  }, [load, attempt])

  return { ...result, retry: () => setAttempt(attempt + 1) }
}
