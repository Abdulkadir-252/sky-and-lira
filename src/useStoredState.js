import { useEffect, useState } from 'react'

function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback
  } catch {
    return fallback
  }
}

// useState that is remembered on this device.
export function useStoredState(key, fallback) {
  const [value, setValue] = useState(() => read(key, fallback))
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // Private browsing can refuse storage. The page still works for this visit.
    }
  }, [key, value])
  return [value, setValue]
}
