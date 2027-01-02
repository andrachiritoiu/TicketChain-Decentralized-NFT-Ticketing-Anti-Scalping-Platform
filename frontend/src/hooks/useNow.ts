import { useEffect, useState } from 'react'

const ONE_MINUTE = 60_000

// Returns the current date and updates it again and again
export function useNow(interval = ONE_MINUTE): Date {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), interval)
    return () => clearInterval(timer)
  }, [interval])

  return now
}
