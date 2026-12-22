import { useEffect, useRef, useState } from 'react'

// Loads data whenever `key` changes. The old request is cancelled, so a slow
// answer for one city can never overwrite the answer for the next.
export function useRemote(key, load) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState({})
  const latestLoad = useRef(load)

  useEffect(() => {
    latestLoad.current = load
  })

  useEffect(() => {
    const controller = new AbortController()
    latestLoad.current(controller.signal).then(
      (data) => setResult({ key, attempt, data }),
      (error) => {
        if (controller.signal.aborted) return
        // Keep showing the last good data for this key if a refresh fails.
        setResult((previous) => ({ key, attempt, error, data: previous.key === key ? previous.data : undefined }))
      },
    )
    return () => controller.abort()
  }, [key, attempt])

  const current = result.key === key
  return {
    data: current ? result.data : undefined,
    error: current && result.attempt === attempt ? result.error : undefined,
    loading: !current || result.attempt !== attempt,
    reload: () => setAttempt((n) => n + 1),
  }
}
